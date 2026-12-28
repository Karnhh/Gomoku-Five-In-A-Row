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

export const atLine = (line: number): number => PAD + line * STEP;
export const xOf = (cell: number): number => atLine(colOf(cell));
export const yOf = (cell: number): number => atLine(rowOf(cell));

/** The viewBox for the whole board, or for a part of it. */
export function viewBoxOf(view: View | undefined): string {
  if (!view) return `0 0 ${FULL} ${FULL}`;
  const [top, left, bottom, right] = view;
  const size = (from: number, to: number) => (to - from) * STEP + PART_MARGIN * 2;
  return [atLine(left) - PART_MARGIN, atLine(top) - PART_MARGIN, size(left, right), size(top, bottom)].join(' ');
}
