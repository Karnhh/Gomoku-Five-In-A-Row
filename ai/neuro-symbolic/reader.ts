// NEURAL SIDE: what we ask the vision model, and how its answer is read.
//
// The model looks at a picture of a board (a screenshot or a photo) and writes
// the position as text.
// It is good at seeing, but nothing guarantees that what it writes is right,
// so everything it returns is checked by the symbolic side (checks.ts).
//
// Gate 1 lives here: the answer must have the agreed shape (15 rows of 15
// characters, using only ".", "X" and "O"). This is the counterpart of the
// "syntax / signature" gate in the course's neuro-symbolic lab.

import { CELLS, SIZE, idx } from '@gomoku/shared/rules';

/** One message of an OpenAI-compatible chat (the format Gemini accepts). */
export type ChatPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };
export interface ChatMessage { role: 'user' | 'assistant'; content: string | ChatPart[] }

export const READ_PROMPT = `You are reading a picture of a Gomoku (five in a row) board: a screenshot, or a photo of a screen or of a real board.

The board has 15 horizontal and 15 vertical lines. Stones sit on the intersections of the lines, not inside the squares.
In a photo the board may be tilted or seen at an angle: follow the lines of the board themselves, not the edges of the picture.
Ignore everything that is not the board: menus, clocks, names, coordinates, reflections and pieces lying beside the board.

Write the position as 15 rows, from the top line of the board to the bottom line.
Each row has exactly 15 characters, from the leftmost line to the rightmost line:
  X = a black stone
  O = a white stone
  . = an empty intersection

Also list every intersection you are not sure about, as [row, column], counting from 1 at the top-left.

Answer with JSON only, in exactly this shape, and nothing else:
{"rows": ["...............", "...", 15 rows in total], "uncertain": [[row, column], ...]}`;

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

/** A position as read from a picture: board[cell] is 0 empty, 1 black, 2 white. */
export interface Reading {
  board: number[];
  /** cells the model said it was unsure about */
  uncertain: number[];
}

export type Gate1 = { ok: true; reading: Reading } | { ok: false; errors: string[] };

/** Find the JSON object in a reply that may also contain reasoning or code fences. */
function extractJson(raw: string): unknown {
  const text = raw.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('no JSON object');
  return JSON.parse(text.slice(start, end + 1));
}

/** Gate 1: does the answer have the agreed shape? */
export function parseReading(raw: string): Gate1 {
  let data: unknown;
  try {
    data = extractJson(raw);
  } catch {
    return { ok: false, errors: ['The answer is not valid JSON. Reply with the JSON object only.'] };
  }
  const rows = (data as { rows?: unknown }).rows;
  if (!Array.isArray(rows)) return { ok: false, errors: ['The JSON has no "rows" list.'] };

  const errors: string[] = [];
  if (rows.length !== SIZE) errors.push(`"rows" must have exactly ${SIZE} rows, but it has ${rows.length}.`);
  const board = new Array<number>(CELLS).fill(0);
  rows.slice(0, SIZE).forEach((row, r) => {
    if (typeof row !== 'string') { errors.push(`Row ${r + 1} is not a string.`); return; }
    const cells = row.replace(/\s/g, '');
    if (cells.length !== SIZE) errors.push(`Row ${r + 1} must have exactly ${SIZE} characters, but it has ${cells.length}: "${cells}".`);
    const bad = [...new Set(cells.replace(/[.XO]/g, ''))];
    if (bad.length) errors.push(`Row ${r + 1} uses characters other than ".", "X" and "O": ${bad.map((c) => `"${c}"`).join(', ')}.`);
    [...cells].slice(0, SIZE).forEach((ch, c) => { board[idx(r, c)] = ch === 'X' ? 1 : ch === 'O' ? 2 : 0; });
  });
  if (errors.length) return { ok: false, errors };

  // "uncertain" is a hint, not part of the contract: keep the well-formed entries, drop the rest
  const uncertain: number[] = [];
  const list = (data as { uncertain?: unknown }).uncertain;
  if (Array.isArray(list)) {
    for (const item of list) {
      if (!Array.isArray(item) || item.length !== 2) continue;
      const [r, c] = item.map(Number);
      if (Number.isInteger(r) && Number.isInteger(c) && r >= 1 && r <= SIZE && c >= 1 && c <= SIZE) uncertain.push(idx(r - 1, c - 1));
    }
  }
  return { ok: true, reading: { board, uncertain: [...new Set(uncertain)] } };
}

/** The board as the 15-line text the model is asked to write (also used for the experiment's answer files). */
export function boardToRows(board: ArrayLike<number>): string[] {
  return Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => ['.', 'X', 'O'][board[idx(r, c)]] ?? '.').join(''));
}
