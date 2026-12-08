// SYMBOLIC SIDE: rules that any real position must obey.
//
// The vision model can misread a picture; these checks catch the readings that
// cannot be a real game. Each one follows from the rules of five in a row
// (shared/rules.ts), so a failure is a proof that the reading is wrong, not a
// guess. This is gate 2, the counterpart of the Z3 proof step in the lab.
//
// What they cannot catch: a misread that still gives a legal position, for
// example one stone placed on the wrong intersection. That is why the reading
// is also compared with a second reading (compareReadings) and finally shown to
// a person to confirm, as the lab concludes for hallucinated facts.

import { CELLS, SIZE, findWinner, winningLine } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';

export interface PositionFacts {
  black: number;
  white: number;
  /** whose move it is, if the game is still going */
  toMove: Player;
  /** the side that already has five in a row, if any */
  winner: Player | null;
}

export type Gate2 = { ok: true; facts: PositionFacts } | { ok: false; errors: string[] };

function hasFive(board: ArrayLike<number>, player: Player): boolean {
  for (let cell = 0; cell < CELLS; cell++) if (board[cell] === player && winningLine(board, cell)) return true;
  return false;
}

/** Gate 2: can this position arise in a real game? */
export function checkPosition(board: ArrayLike<number>): Gate2 {
  let black = 0, white = 0;
  for (let i = 0; i < CELLS; i++) {
    if (board[i] === 1) black++;
    else if (board[i] === 2) white++;
  }
  const errors: string[] = [];

  // Rule: black moves first and the players alternate, so black has as many stones as white, or one more.
  if (black - white !== 0 && black - white !== 1) {
    errors.push(
      `The reading has ${black} black (X) and ${white} white (O) stones. That is impossible: black moves first and the players alternate, `
      + 'so black must have the same number of stones as white, or exactly one more. Some stones were missed or read as the wrong colour.',
    );
  }

  // Rule: the game ends as soon as someone makes five, so both sides cannot have five,
  // and whoever has five made the last move.
  const blackFive = hasFive(board, 1);
  const whiteFive = hasFive(board, 2);
  if (blackFive && whiteFive) {
    errors.push('Both black and white have five in a row. That is impossible: the game ends as soon as one side makes five.');
  } else if (blackFive && black !== white + 1) {
    errors.push(`Black has five in a row, so black made the last move and must have one stone more than white, but the reading has ${black} black and ${white} white.`);
  } else if (whiteFive && black !== white) {
    errors.push(`White has five in a row, so white made the last move and must have as many stones as black, but the reading has ${black} black and ${white} white.`);
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    facts: { black, white, toMove: black === white ? 1 : 2, winner: findWinner(board)?.winner ?? null },
  };
}

/** Undo a 90° clockwise turn of the picture: the reading of the turned picture, back in the original orientation. */
export function unrotate(turned: ArrayLike<number>): number[] {
  // turning clockwise sends the point (r, c) to (c, SIZE-1-r)
  const out = new Array<number>(CELLS).fill(0);
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) out[r * SIZE + c] = turned[c * SIZE + (SIZE - 1 - r)];
  return out;
}

/** Turn a board 90° clockwise (used by tests and by the mock model). */
export function rotate(board: ArrayLike<number>): number[] {
  const out = new Array<number>(CELLS).fill(0);
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) out[c * SIZE + (SIZE - 1 - r)] = board[r * SIZE + c];
  return out;
}

/**
 * Gate 3: read the same position twice, the second time from a picture turned
 * 90°, and compare. A real position does not change when the picture is turned,
 * so every intersection where the two readings disagree is suspect. This is the
 * counterpart of the lab's consistency test, made automatic.
 */
export function compareReadings(a: ArrayLike<number>, bTurned: ArrayLike<number>): number[] {
  const b = unrotate(bTurned);
  const differ: number[] = [];
  for (let i = 0; i < CELLS; i++) if (a[i] !== b[i]) differ.push(i);
  return differ;
}
