// The geometry both searches stand on, worked out once.
//
// A "window" is a run of 5 consecutive points on the board (there are 572). A
// window that holds k stones of one player and none of another is a line that
// player can still complete, so counting those windows by k gives the features
// of the evaluation function.

import { ALL_CELLS, DIRS, WIN_LENGTH, colOf, idx, inBounds, rowOf } from '@gomoku/shared/rules';
import type { Direction } from '@gomoku/shared/rules';

/** Stones in a window that needs only one more. */
export const FOUR = WIN_LENGTH - 1;

/** Eval weights w[k] for a window with k own stones and no enemy stones. */
export const EVAL_WEIGHTS: readonly number[] = [0, 1, 12, 120, 1500];
/** Side to move already has four in an open window: it completes five next move. */
export const FOUR_TO_MOVE = 50_000;
/** Opponent has fours that need two different blocking points: cannot stop both. */
export const DOUBLE_FOUR_AGAINST = -40_000;

/**
 * Quick per-move score, used for move ordering and for limiting candidates:
 * ATTACK[k] for each window the move extends to k + 1 own stones…
 */
export const ATTACK: readonly number[] = [1, 4, 30, 300, 200_000];
/** …and DEFEND[k] for each window holding k enemy stones that the move breaks. */
export const DEFEND: readonly number[] = [1, 3, 20, 220, 40_000];

/** The window that starts at `cell` and runs in one direction, or none if it would leave the board. */
function windowFrom(cell: number, [dRow, dCol]: Direction): number[][] {
  const row = rowOf(cell);
  const col = colOf(cell);
  if (!inBounds(row + dRow * FOUR, col + dCol * FOUR)) return [];
  return [Array.from({ length: WIN_LENGTH }, (_, k) => idx(row + dRow * k, col + dCol * k))];
}

const WINDOWS = ALL_CELLS.flatMap((cell) => DIRS.flatMap((direction) => windowFrom(cell, direction)));

/** Number of windows of five on the board (572). */
export const WINDOW_COUNT = WINDOWS.length;
/** WINDOW_CELLS[id * WIN_LENGTH + k]: the k-th point of the window with that id. */
export const WINDOW_CELLS: readonly number[] = WINDOWS.flat();
/** CELL_WINDOWS[cell]: the ids of all windows that contain the point. */
export const CELL_WINDOWS: readonly number[][] = ALL_CELLS.map(() => []);
WINDOWS.forEach((cells, id) => cells.forEach((cell) => CELL_WINDOWS[cell].push(id)));

/** How far from a stone a move is still worth a look. */
const REACH = 2;

/** Points within 2 steps (a 5×5 square) of each cell. */
export const NEAR: readonly number[][] = ALL_CELLS.map((cell) =>
  ALL_CELLS.filter(
    (to) => to !== cell && Math.abs(rowOf(to) - rowOf(cell)) <= REACH && Math.abs(colOf(to) - colOf(cell)) <= REACH,
  ),
);
