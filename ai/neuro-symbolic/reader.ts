// NEURAL SIDE: what we ask the vision model, and how its answer is read.
//
// The model looks at a picture of a board (a screenshot or a photo) and points
// at things: the four corners of the grid and every stone, as positions in the
// picture. It does not have to count lines; vision models are good at pointing
// and bad at counting. Turning those positions into intersections is exact
// arithmetic, done on the symbolic side (geometry.ts).
//
// Gate 1 lives here: the answer must have the agreed shape. This is the
// counterpart of the "syntax / signature" gate in the course's neuro-symbolic lab.

import { BLACK, EMPTY, SIZE, WHITE, emptyBoard, idx } from '@gomoku/shared/rules';
import type { Board } from '@gomoku/shared/rules';

/** One part of a chat message: text, or a picture as a data URL. */
export type ChatPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };
/** One message of an OpenAI-compatible chat (the format Gemini accepts). */
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string | ChatPart[];
}

/** The instructions sent with the picture (in English, whatever language the page is in). */
export const READ_PROMPT = `This picture shows a Gomoku (five in a row) board: a screenshot, or a photo of a screen or of a real board.
The board is a grid of 15 horizontal and 15 vertical lines. Stones sit on the intersections of the lines, not inside the squares.

Find:
1. The four corners of the grid: the intersections where the outermost lines meet. Not the edge of the board, frame or picture around the grid.
2. Every black stone and every white stone that sits on the grid. Ignore stones in bowls or beside the grid, stones drawn in menus, icons or player cards, reflections, and anything else that is not on the grid.

Give every position as [y, x], normalized to 0-1000: [0, 0] is the top-left of the picture and [1000, 1000] the bottom-right.
In a photo the grid may be tilted or seen at an angle; give the corners where they really are.

Answer with JSON only, in exactly this shape:
{"corners": {"top_left": [y, x], "top_right": [y, x], "bottom_right": [y, x], "bottom_left": [y, x]}, "black": [[y, x], ...], "white": [[y, x], ...]}`;

/** The names of the corners in the model's answer, in the order of the prompt. */
const CORNER_NAMES = ['top_left', 'top_right', 'bottom_right', 'bottom_left'] as const;
const PAIR = { type: 'array', items: { type: 'number' } };
/**
 * The same shape as a JSON Schema, for providers that can enforce it
 * ("structured output"). Without it, small models sometimes write broken JSON.
 */
export const READ_FORMAT = {
  type: 'json_schema',
  json_schema: {
    name: 'board_points',
    schema: {
      type: 'object',
      properties: {
        corners: {
          type: 'object',
          properties: { top_left: PAIR, top_right: PAIR, bottom_right: PAIR, bottom_left: PAIR },
          required: CORNER_NAMES,
        },
        black: { type: 'array', items: PAIR },
        white: { type: 'array', items: PAIR },
      },
      required: ['corners', 'black', 'white'],
    },
  },
} as const;
/** Type of READ_FORMAT, for the model call's `format` argument. */
export type ResponseFormat = typeof READ_FORMAT;

/** The first request: the instructions and the picture. */
export function firstMessage(imageDataUrl: string): ChatMessage {
  return {
    role: 'user',
    content: [
      { type: 'text', text: READ_PROMPT },
      { type: 'image_url', image_url: { url: imageDataUrl } },
    ],
  };
}

/** A position in the picture, [y, x], each 0–1000. */
export type Point = [number, number];
/** The four corners of the grid, where the outermost lines meet. */
export interface Corners {
  topLeft: Point;
  topRight: Point;
  bottomRight: Point;
  bottomLeft: Point;
}
/** What the model pointed at. */
export interface PointReading {
  corners: Corners;
  /** every black stone on the grid */
  black: Point[];
  /** every white stone on the grid */
  white: Point[];
}

/** Result of gate 1: the reading, or what is wrong with the answer's shape. */
export type Gate1 = { ok: true; reading: PointReading } | { ok: false; errors: string[] };

/** Find the JSON object in a reply that may also contain reasoning or code fences. */
function extractJson(raw: string): unknown {
  const text = raw.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('no JSON object');
  return JSON.parse(text.slice(start, end + 1));
}

/** The far edges of the picture: positions are normalized. */
const PICTURE_SIZE = 1000;
const isCoordinate = (n: unknown): boolean => typeof n === 'number' && n >= 0 && n <= PICTURE_SIZE;
const isPoint = (p: unknown): p is Point => Array.isArray(p) && p.length === 2 && p.every(isCoordinate);
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Collects what is wrong with an answer while its parts are read. */
class AnswerParts {
  readonly errors: string[] = [];
  private readonly answer: Record<string, unknown>;

  constructor(answer: Record<string, unknown>) {
    this.answer = answer;
  }

  /** The four corners, or null if one of them is missing or no point. */
  corners(): Corners | null {
    const { corners } = this.answer;
    if (!isObject(corners)) {
      this.errors.push('The JSON has no "corners" object.');
      return null;
    }
    const points = CORNER_NAMES.flatMap((name) => {
      const point = corners[name];
      if (isPoint(point)) return [point];
      this.errors.push(`"corners.${name}" must be [y, x] with two numbers from 0 to 1000.`);
      return [];
    });
    if (points.length < CORNER_NAMES.length) return null;
    const [topLeft, topRight, bottomRight, bottomLeft] = points;
    return { topLeft, topRight, bottomRight, bottomLeft };
  }

  stones(color: 'black' | 'white'): Point[] {
    const list = this.answer[color];
    if (!Array.isArray(list)) {
      this.errors.push(`The JSON has no "${color}" list (use [] if there are no ${color} stones).`);
      return [];
    }
    return list.flatMap((item: unknown, i) => {
      if (isPoint(item)) return [item];
      this.errors.push(
        `"${color}" item ${i + 1} must be [y, x] with two numbers from 0 to 1000, but it is ${JSON.stringify(item)}.`,
      );
      return [];
    });
  }
}

/** Gate 1: does the answer have the agreed shape? */
export function parseReading(raw: string): Gate1 {
  let answer: unknown;
  try {
    answer = extractJson(raw);
  } catch {
    return {
      ok: false,
      errors: ['The answer is not valid JSON. Reply with the JSON object only, in the agreed shape.'],
    };
  }
  if (!isObject(answer)) return { ok: false, errors: ['The answer is not a JSON object.'] };
  const parts = new AnswerParts(answer);
  const corners = parts.corners();
  const [black, white] = [parts.stones('black'), parts.stones('white')];
  if (!corners || parts.errors.length) return { ok: false, errors: parts.errors };
  return { ok: true, reading: { corners, black, white } };
}

/** How a stone of each color, or none, is written in the rows of a board. */
const MARKS: Readonly<Record<number, string>> = { [EMPTY]: '.', [BLACK]: 'X', [WHITE]: 'O' };
const STONES: Readonly<Record<string, number>> = { '.': EMPTY, X: BLACK, O: WHITE };

/** A board as 15 lines of ".", "X" (black) and "O" (white): the experiment's answer files and "Copy as text". */
export function boardToRows(board: Board): string[] {
  const row = (r: number) => Array.from({ length: SIZE }, (_, c) => MARKS[board[idx(r, c)]] ?? MARKS[EMPTY]).join('');
  return Array.from({ length: SIZE }, (_, r) => row(r));
}

/** The reverse of boardToRows; null if the text is not 15 lines of 15 such characters. */
export function rowsToBoard(rows: string[]): number[] | null {
  const lines = rows.map((line) => line.replace(/\s/g, '')).filter(Boolean);
  if (lines.length !== SIZE || lines.some((line) => !/^[.XO]{15}$/.test(line))) return null;
  const board = emptyBoard();
  lines.forEach((line, r) => [...line].forEach((mark, c) => (board[idx(r, c)] = STONES[mark])));
  return board;
}
