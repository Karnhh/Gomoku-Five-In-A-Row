// SYMBOLIC SIDE, part 2: rules that any real position must obey.
//
// The vision model can misread a picture; these checks catch the readings that
// cannot be a real game. Each one follows from the rules of five in a row
// (shared/rules.ts), so a failure is a proof that the reading is wrong, not a
// guess. This is gate 3, the counterpart of the Z3 proof step in the lab.
//
// What they cannot catch: a misread that still gives a legal position, for
// example one stone placed on the wrong intersection. That is why stones far
// from an intersection are marked (geometry.ts), a second reading can be
// compared (compareReadings), and a person confirms the board in the end, as
// the lab concludes for hallucinated facts.

import { CELLS, findWinner, winningLine } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';

/** What gate 3 works out about a position that passes. */
export interface PositionFacts {
  /** black stones on the board */
  black: number;
  /** white stones on the board */
  white: number;
  /** whose move it is, if the game is still going */
  toMove: Player;
  /** the side that already has five in a row, if any */
  winner: Player | null;
}

/** Result of gate 3: the facts of a possible position, or the rules it breaks. */
export type Gate3 = { ok: true; facts: PositionFacts } | { ok: false; errors: string[] };

function hasFive(board: ArrayLike<number>, player: Player): boolean {
  for (let cell = 0; cell < CELLS; cell++) if (board[cell] === player && winningLine(board, cell)) return true;
  return false;
}

/** Gate 3: can this position arise in a real game? */
export function checkPosition(board: ArrayLike<number>): Gate3 {
  let black = 0;
  let white = 0;
  for (let i = 0; i < CELLS; i++) {
    if (board[i] === 1) black++;
    else if (board[i] === 2) white++;
  }
  const errors: string[] = [];

  // Rule: black moves first and the players alternate, so black has as many stones as white, or one more.
  if (black - white !== 0 && black - white !== 1) {
    errors.push(
      `The reading has ${black} black (X) and ${white} white (O) stones. That is impossible: black moves first and the players alternate, ` +
        'so black must have the same number of stones as white, or exactly one more. Some stones were missed or read as the wrong color.',
    );
  }

  // Rule: the game ends as soon as someone makes five, so both sides cannot have five,
  // and whoever has five made the last move.
  const blackFive = hasFive(board, 1);
  const whiteFive = hasFive(board, 2);
  if (blackFive && whiteFive) {
    errors.push(
      'Both black and white have five in a row. That is impossible: the game ends as soon as one side makes five.',
    );
  } else if (blackFive && black !== white + 1) {
    errors.push(
      `Black has five in a row, so black made the last move and must have one stone more than white, but the reading has ${black} black and ${white} white.`,
    );
  } else if (whiteFive && black !== white) {
    errors.push(
      `White has five in a row, so white made the last move and must have as many stones as black, but the reading has ${black} black and ${white} white.`,
    );
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    facts: { black, white, toMove: black === white ? 1 : 2, winner: findWinner(board)?.winner ?? null },
  };
}

/**
 * The points where two readings of the same position disagree. Used when the
 * picture is read a second time, zoomed in on the board: a real position does
 * not change between the two pictures, so every difference is suspect. This is
 * the counterpart of the lab's consistency test.
 */
export function compareReadings(a: ArrayLike<number>, b: ArrayLike<number>): number[] {
  const differ: number[] = [];
  for (let i = 0; i < CELLS; i++) if (a[i] !== b[i]) differ.push(i);
  return differ;
}
