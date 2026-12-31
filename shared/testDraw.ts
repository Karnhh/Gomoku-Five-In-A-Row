// For the tests: games that fill the board without a winner.
import { ALL_CELLS, colOf, rowOf } from './rules.ts';

/** Which player gets the cell at a place, counted from 0. */
type GroupOf = (row: number, col: number) => number;

/** Two and two next to each other, and the other color above them: at most two in a line. */
const inPairs: GroupOf = (row, col) => Math.floor((col + 2 * row) / 2) % 2;
/** As a knight moves on: no two next to each other, in any direction. */
const knightly: GroupOf = (row, col) => (col + 2 * row) % 5;

/** Every cell once, in an order in which nobody of so many players ever gets five in a row. */
export function drawnGame(players: 2 | 5): number[] {
  const groupOf = players === 2 ? inPairs : knightly;
  const groups = Array.from({ length: players }, (_, group) =>
    ALL_CELLS.filter((cell) => groupOf(rowOf(cell), colOf(cell)) === group),
  ).sort((x, y) => y.length - x.length); // on a board of 225 points the first of two gets one stone more
  return groups[0].flatMap((_, turn) => groups.map((cells) => cells[turn])).filter((cell) => cell !== undefined);
}
