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

import type { Board, Player } from '@gomoku/shared/rules';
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

const textOf = (reply: ModelReply) => (typeof reply === 'string' ? reply : reply.text);
const modelOf = (reply: ModelReply) => (typeof reply === 'string' ? null : reply.model);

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

/** What the model is told about its answer. */
function feedbackText(errors: string[]): string {
  const problems = errors.map((error) => `- ${error}`);
  return [
    'Your answer cannot be right:',
    ...problems,
    'Look at the picture again and send the whole corrected JSON, in the same shape.',
  ].join('\n');
}

type Accepted = Omit<ReadOutcome, 'attempts'>;
/** What the gates make of one answer. */
type Verdict = { accepted: Accepted } | { failedGate: 1 | 2 | 3; errors: string[]; noBoard?: boolean };

/** Sends an answer through the three gates. */
function throughGates(raw: string): Verdict {
  const shape = parseReading(raw);
  if (!shape.ok) return { failedGate: 1, errors: shape.errors };
  const { reading } = shape;
  if (reading.black.length + reading.white.length === 0) {
    return { failedGate: 1, errors: ['The answer has no stones.'], noBoard: true };
  }
  const geometry = placeStones(reading);
  if (!geometry.ok) return { failedGate: 2, errors: geometry.errors };
  const rules = checkPosition(geometry.board);
  if (!rules.ok) return { failedGate: 3, errors: rules.errors };
  const { board, stones, suspects } = geometry;
  return { accepted: { board, corners: reading.corners, stones, suspects, facts: rules.facts } };
}

/** How long to go on. */
export interface ReadLimits {
  maxTries?: number;
  signal?: AbortSignal;
}

/** Read one picture, checking every answer and sending the problems back, up to `maxTries` times. */
export async function readWithFeedback(
  imageDataUrl: string,
  model: ModelCall,
  { maxTries = MAX_TRIES, signal }: ReadLimits = {},
): Promise<ReadOutcome> {
  const messages: ChatMessage[] = [firstMessage(imageDataUrl)];
  const attempts: Attempt[] = [];
  while (attempts.length < maxTries) {
    signal?.throwIfAborted();
    const reply = await model(messages, READ_FORMAT, signal);
    signal?.throwIfAborted();
    const answer = { raw: textOf(reply), model: modelOf(reply) };
    const verdict = throughGates(answer.raw);
    if ('accepted' in verdict) {
      attempts.push({ ...answer, failedGate: null, errors: [], feedback: null });
      return { ...verdict.accepted, attempts };
    }
    const { failedGate, errors } = verdict;
    // Most likely a picture without a board. An empty board is no use to anyone, and asking again
    // would only tempt the model to make stones up.
    const isLast = verdict.noBoard || attempts.length + 1 === maxTries;
    const feedback = isLast ? null : feedbackText(errors);
    attempts.push({ ...answer, failedGate, errors, feedback });
    if (feedback === null) break;
    messages.push({ role: 'assistant', content: answer.raw }, { role: 'user', content: feedback });
  }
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
  { previous, ...limits }: ReadLimits & { previous?: Board | null } = {},
): Promise<BoardFromPicture> {
  const reading = await readWithFeedback(image, model, limits);
  const { board, facts } = reading;
  if (!board || !facts) {
    return { board: null, toMove: null, winner: null, suspects: [], disagreements: null, reading };
  }
  const differ = previous ? compareReadings(board, previous) : null;
  return {
    board,
    toMove: facts.winner ? null : facts.toMove,
    winner: facts.winner,
    suspects: [...new Set([...reading.suspects, ...(differ ?? [])])].sort((a, b) => a - b),
    disagreements: differ?.length ?? null,
    reading,
  };
}
