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

import { ALL_CELLS, BLACK, EMPTY, WHITE, findWinner, winningLine } from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';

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

/** The points where a player has a stone. */
const stonesOf = (board: Board, player: Player): number[] => ALL_CELLS.filter((cell) => board[cell] === player);

/** Rule: black moves first and the players alternate, so black has as many stones as white, or one more. */
function countError(black: number, white: number): string | null {
  if (black === white || black === white + 1) return null;
  return (
    `The reading has ${black} black (X) and ${white} white (O) stones. That is impossible: black moves first and the players alternate, ` +
    'so black must have the same number of stones as white, or exactly one more. Some stones were missed or read as the wrong color.'
  );
}

/** Is there a stone without which nobody has five yet? It lies in every five, so also in the line that is given. */
const hasLastStone = (board: Board, line: readonly number[]): boolean =>
  line.some((last) => !findWinner(ALL_CELLS.map((cell) => (cell === last ? EMPTY : board[cell]))));

/**
 * Rule: the game ends as soon as someone makes five, so both sides cannot have five, whoever has five made the last
 * move, and that one stone completed all their fives: it can join two short lines into a long one or finish two lines
 * that cross, but not two that have no stone in common.
 */
function fiveError(board: Board, blacks: number[], whites: number[]): string | null {
  const [black, white] = [blacks.length, whites.length];
  const hasFive = (stones: number[]) => stones.some((cell) => winningLine(board, cell));
  const blackFive = hasFive(blacks);
  const whiteFive = hasFive(whites);
  if (blackFive && whiteFive) {
    return 'Both black and white have five in a row. That is impossible: the game ends as soon as one side makes five.';
  }
  if (blackFive && black !== white + 1) {
    return `Black has five in a row, so black made the last move and must have one stone more than white, but the reading has ${black} black and ${white} white.`;
  }
  if (whiteFive && black !== white) {
    return `White has five in a row, so white made the last move and must have as many stones as black, but the reading has ${black} black and ${white} white.`;
  }
  const won = findWinner(board);
  if (won && !hasLastStone(board, won.line)) {
    return `${won.winner === BLACK ? 'Black' : 'White'} has more than one five in a row, and no single stone completes all of them. That is impossible: the game ends with the first five.`;
  }
  return null;
}

/** Gate 3: can this position arise in a real game? */
export function checkPosition(board: Board): Gate3 {
  const blacks = stonesOf(board, BLACK);
  const whites = stonesOf(board, WHITE);
  const [black, white] = [blacks.length, whites.length];
  const errors = [countError(black, white), fiveError(board, blacks, whites)].filter((error) => error !== null);
  if (errors.length) return { ok: false, errors };
  const toMove = black === white ? BLACK : WHITE;
  return { ok: true, facts: { black, white, toMove, winner: findWinner(board)?.winner ?? null } };
}

/**
 * The points where two readings of the same position disagree. Used when the
 * picture is read a second time, zoomed in on the board: a real position does
 * not change between the two pictures, so every difference is suspect. This is
 * the counterpart of the lab's consistency test.
 */
export const compareReadings = (a: Board, b: Board): number[] => ALL_CELLS.filter((cell) => a[cell] !== b[cell]);
