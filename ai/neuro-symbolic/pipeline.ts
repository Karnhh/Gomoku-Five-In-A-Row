// THE NEURO-SYMBOLIC LOOP: neural reading, symbolic checking, feedback.
//
//   picture ──► [vision model points at corners and stones] ──► gate 1: answer shape ──✗──┐
//                      ▲                                              │ ✓                  │
//                      │                       gate 2: geometry (stones on intersections) ✗┤
//                      │                                              │ ✓                  │
//                      │                            gate 3: rules of the game ───────────✗─┤
//                      │                                              │ ✓                  │
//                      │                                          accepted                 │
//                      └──────────── feedback: what was wrong ◄────────────────────────────┘
//                                    at most 3 tries
//
// Stones that sit a little far from their intersection are marked as suspects.
// The person may also read the picture again, zoomed in on the board; the two
// readings are compared and every difference is marked too. After the person
// confirms the board, the game-playing engine (../game-playing) finds the best
// move. The model never chooses a move.
//
// The model is passed in as a function, so this file has no network code and
// can be tested with a fake model.

import type { Player } from '@gomoku/shared/rules';
import { checkPosition, compareReadings } from './checks.ts';
import type { PositionFacts } from './checks.ts';
import { placeStones } from './geometry.ts';
import type { PlacedStone } from './geometry.ts';
import { READ_FORMAT, firstMessage, parseReading } from './reader.ts';
import type { ChatMessage, Corners, ResponseFormat } from './reader.ts';

/** The model's answer, and which model gave it (a server may fall back to another model). */
export type ModelReply = string | { text: string; model: string };
/** Ask the model; `format` is the answer shape, for providers that can enforce it. */
export type ModelCall = (messages: ChatMessage[], format?: ResponseFormat, signal?: AbortSignal) => Promise<ModelReply>;

const textOf = (r: ModelReply) => (typeof r === 'string' ? r : r.text);
const modelOf = (r: ModelReply) => (typeof r === 'string' ? null : r.model);

/** Answers asked for per picture before giving up. */
export const MAX_TRIES = 3;

/** One answer from the model and what the gates made of it. */
export interface Attempt {
  /** the model's raw answer */
  raw: string;
  /** which model answered, when the server says */
  model: string | null;
  /** which gate stopped it, or null if it passed all three */
  failedGate: 1 | 2 | 3 | null;
  /** that gate's reasons, empty if it passed */
  errors: string[];
  /** the text sent back to the model for its next try */
  feedback: string | null;
}

/** Result of reading one picture: the accepted answer, if any, and every attempt. */
export interface ReadOutcome {
  /** the accepted board, or null if every try failed */
  board: number[] | null;
  /** the grid corners of the accepted answer, [y, x] 0–1000 */
  corners: Corners | null;
  /** every stone of the accepted answer, with where it was pointed at */
  stones: PlacedStone[];
  /** stones a little far from their intersection */
  suspects: number[];
  /** what gate 3 worked out about the accepted board */
  facts: PositionFacts | null;
  /** every answer, in order, including the accepted one */
  attempts: Attempt[];
}

function feedbackText(errors: string[]): string {
  return (
    'Your answer cannot be right:\n- ' +
    errors.join('\n- ') +
    '\nLook at the picture again and send the whole corrected JSON, in the same shape.'
  );
}

/** Read one picture, checking every answer and sending the problems back, up to `maxTries` times. */
export async function readWithFeedback(
  imageDataUrl: string,
  model: ModelCall,
  maxTries = MAX_TRIES,
  signal?: AbortSignal,
): Promise<ReadOutcome> {
  const messages: ChatMessage[] = [firstMessage(imageDataUrl)];
  const attempts: Attempt[] = [];
  const reject = (raw: string, by: string | null, gate: 1 | 2 | 3, errors: string[]) => {
    const feedback = feedbackText(errors);
    attempts.push({ raw, model: by, failedGate: gate, errors, feedback });
    messages.push({ role: 'assistant', content: raw }, { role: 'user', content: feedback });
  };
  for (let t = 0; t < maxTries; t++) {
    signal?.throwIfAborted();
    const reply = await model(messages, READ_FORMAT, signal);
    signal?.throwIfAborted();
    const raw = textOf(reply);
    const by = modelOf(reply);
    const g1 = parseReading(raw);
    if (!g1.ok) {
      reject(raw, by, 1, g1.errors);
      continue;
    }
    if (g1.reading.black.length + g1.reading.white.length === 0) {
      // Most likely a picture without a board. An empty board is no use to anyone, and asking again
      // would only tempt the model to make stones up.
      reject(raw, by, 1, ['The answer has no stones.']);
      break;
    }
    const g2 = placeStones(g1.reading);
    if (!g2.ok) {
      reject(raw, by, 2, g2.errors);
      continue;
    }
    const g3 = checkPosition(g2.board);
    if (!g3.ok) {
      reject(raw, by, 3, g3.errors);
      continue;
    }
    attempts.push({ raw, model: by, failedGate: null, errors: [], feedback: null });
    return {
      board: g2.board,
      corners: g1.reading.corners,
      stones: g2.stones,
      suspects: g2.suspects,
      facts: g3.facts,
      attempts,
    };
  }
  // the last feedback was never sent
  const last = attempts[attempts.length - 1];
  if (last) last.feedback = null;
  return { board: null, corners: null, stones: [], suspects: [], facts: null, attempts };
}

/** What the site shows after reading a picture. */
export interface BoardFromPicture {
  /** the board to show the person, or null if it could not be read */
  board: number[] | null;
  /** whose move it is on that board, if the game is still going */
  toMove: Player | null;
  /** the side that already has five, if any */
  winner: Player | null;
  /** points a person should check: stones far from their intersection, and differences from the previous reading */
  suspects: number[];
  /** how many points differ from the previous reading; null if there was none */
  disagreements: number | null;
  /** the full record of the reading, for the details view */
  reading: ReadOutcome;
}

/**
 * The whole pipeline for one picture. `previous` is the board from an earlier
 * reading of the same position (for example before zooming in on the board);
 * every point where the two differ is marked as suspect.
 */
export async function boardFromPicture(
  image: string,
  model: ModelCall,
  options: { previous?: ArrayLike<number> | null; maxTries?: number; signal?: AbortSignal } = {},
): Promise<BoardFromPicture> {
  const reading = await readWithFeedback(image, model, options.maxTries ?? MAX_TRIES, options.signal);
  if (!reading.board || !reading.facts) {
    return { board: null, toMove: null, winner: null, suspects: [], disagreements: null, reading };
  }
  const differ = options.previous ? compareReadings(reading.board, options.previous) : null;
  return {
    board: reading.board,
    toMove: reading.facts.winner ? null : reading.facts.toMove,
    winner: reading.facts.winner,
    suspects: [...new Set([...reading.suspects, ...(differ ?? [])])].sort((a, b) => a - b),
    disagreements: differ ? differ.length : null,
    reading,
  };
}
