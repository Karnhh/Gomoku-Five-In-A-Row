// Where the points of the board are in the drawing, in SVG units.
import { SIZE, colOf, rowOf } from '@gomoku/shared/rules';
import type { View } from '../data/positions.ts';

/** Distance between two lines. */
export const STEP = 32;
/** Margin around the grid, room for the coordinates. */
export const PAD = 30;
/** Width and height of the whole drawing. */
export const FULL = PAD * 2 + STEP * (SIZE - 1);
/** Around the outer points of a part of the board: half a square and a bit, so that whole stones are seen. */
const PART_MARGIN = STEP / 2 + 3;

/** How large the things on a point are drawn. */
export const RADIUS = {
  stone: 13.5,
  heat: 12.5,
  /** a sign such as ★ */
  mark: 9,
  /** a candidate move */
  dot: 5,
  /** one of the five marked points of the empty board */
  star: 3,
  /** the point the keyboard is on */
  focus: 15,
  /** around the last stone, or on it */
  lastRing: 12,
  lastDot: 4,
} as const;

/** Where a line is, counted from 0. */
export const atLine = (line: number): number => PAD + line * STEP;
/** The middle of a point. */
export const xOf = (cell: number): number => atLine(colOf(cell));
export const yOf = (cell: number): number => atLine(rowOf(cell));

/** The viewBox for the whole board, or for a part of it. */
export function viewBoxOf(view: View | undefined): string {
  if (!view) return `0 0 ${FULL} ${FULL}`;
  const [top, left, bottom, right] = view;
  const size = (from: number, to: number) => (to - from) * STEP + PART_MARGIN * 2;
  return [atLine(left) - PART_MARGIN, atLine(top) - PART_MARGIN, size(left, right), size(top, bottom)].join(' ');
}
