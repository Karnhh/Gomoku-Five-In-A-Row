// THE NEURO-SYMBOLIC LOOP: neural reading, symbolic checking, feedback.
//
//   picture ──► [vision model reads it] ──► gate 1: shape ──✗──┐
//                      ▲                         │ ✓            │
//                      │                   gate 2: rules ──✗────┤
//                      │                         │ ✓            │
//                      │                    accepted            │
//                      └───────── feedback (what was wrong) ◄───┘   at most 3 tries
//
//   then gate 3: a second reading of the picture turned 90°; where the two
//   readings disagree, the point is marked as suspect for a person to check.
//
// After a person confirms the board, the game-playing engine (../game-playing)
// finds the best move. The model never chooses a move.
//
// The model is passed in as a function, so this file has no network code and
// can be tested with a fake model.

import type { Player } from '@gomoku/shared/rules';
import { checkPosition, compareReadings } from './checks.ts';
import type { PositionFacts } from './checks.ts';
import { firstMessage, parseReading } from './reader.ts';
import type { ChatMessage } from './reader.ts';

/** The model's answer, and which model gave it (a server may fall back to another model). */
export type ModelReply = string | { text: string; model: string };
/** Ask the model; returns its answer. */
export type ModelCall = (messages: ChatMessage[]) => Promise<ModelReply>;

const textOf = (r: ModelReply) => (typeof r === 'string' ? r : r.text);
const modelOf = (r: ModelReply) => (typeof r === 'string' ? null : r.model);

export const MAX_TRIES = 3;

export interface Attempt {
  /** the model's raw answer */
  raw: string;
  /** which model answered, when the server says */
  model: string | null;
  /** which gate stopped it, or null if it passed both */
  failedGate: 1 | 2 | null;
  errors: string[];
  /** the text sent back to the model for its next try */
  feedback: string | null;
}

export interface ReadOutcome {
  /** the accepted board, or null if every try failed */
  board: number[] | null;
  uncertain: number[];
  facts: PositionFacts | null;
  attempts: Attempt[];
}

function feedbackText(errors: string[]): string {
  return 'Your reading cannot be right:\n- ' + errors.join('\n- ')
    + '\nLook at the picture again and send the whole corrected JSON, in the same shape.';
}

/** Read one picture, checking every answer and sending the problems back, up to MAX_TRIES times. */
export async function readWithFeedback(imageDataUrl: string, model: ModelCall, maxTries = MAX_TRIES): Promise<ReadOutcome> {
  const messages: ChatMessage[] = [firstMessage(imageDataUrl)];
  const attempts: Attempt[] = [];
  for (let t = 0; t < maxTries; t++) {
    const reply = await model(messages);
    const raw = textOf(reply);
    const by = modelOf(reply);
    const g1 = parseReading(raw);
    if (!g1.ok) {
      const feedback = feedbackText(g1.errors);
      attempts.push({ raw, model: by, failedGate: 1, errors: g1.errors, feedback });
      messages.push({ role: 'assistant', content: raw }, { role: 'user', content: feedback });
      continue;
    }
    const g2 = checkPosition(g1.reading.board);
    if (!g2.ok) {
      const feedback = feedbackText(g2.errors);
      attempts.push({ raw, model: by, failedGate: 2, errors: g2.errors, feedback });
      messages.push({ role: 'assistant', content: raw }, { role: 'user', content: feedback });
      continue;
    }
    attempts.push({ raw, model: by, failedGate: null, errors: [], feedback: null });
    return { board: g1.reading.board, uncertain: g1.reading.uncertain, facts: g2.facts, attempts };
  }
  // the last feedback was never sent
  const last = attempts[attempts.length - 1];
  if (last) last.feedback = null;
  return { board: null, uncertain: [], facts: null, attempts };
}

export interface BoardFromPicture {
  /** the board to show the person, or null if it could not be read */
  board: number[] | null;
  toMove: Player | null;
  winner: Player | null;
  /** points a person should check: disagreements between the two readings, plus the model's own doubts */
  suspects: number[];
  /** how many points the two readings disagreed on; null if there was no usable second reading */
  disagreements: number | null;
  main: ReadOutcome;
  /** the reading of the picture turned 90°, if one was sent */
  check: ReadOutcome | null;
}

/**
 * The whole pipeline for one picture: read it (with feedback), read the turned
 * copy the same way, and compare. Both readings run at the same time.
 */
export async function boardFromPicture(
  image: string,
  turnedImage: string | null,
  model: ModelCall,
  maxTries = MAX_TRIES,
): Promise<BoardFromPicture> {
  const [main, check] = await Promise.all([
    readWithFeedback(image, model, maxTries),
    turnedImage ? readWithFeedback(turnedImage, model, maxTries) : Promise.resolve(null),
  ]);
  if (!main.board || !main.facts) {
    return { board: null, toMove: null, winner: null, suspects: [], disagreements: null, main, check };
  }
  const differ = check?.board ? compareReadings(main.board, check.board) : null;
  const suspects = [...new Set([...(differ ?? []), ...main.uncertain])].sort((x, y) => x - y);
  return {
    board: main.board,
    toMove: main.facts.winner ? null : main.facts.toMove,
    winner: main.facts.winner,
    suspects,
    disagreements: differ ? differ.length : null,
    main,
    check,
  };
}
