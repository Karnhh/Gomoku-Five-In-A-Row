// SYMBOLIC SIDE, part 1: from what the model pointed at to a board.
//
// The model gives the four corners of the grid and a position for every stone.
// The corners fix a projective map (a homography) between the picture and the
// grid, so every stone's position can be turned into grid coordinates exactly,
// even when a photo shows the board at an angle. Each stone then goes to the
// nearest intersection.
//
// Gate 2 lives here. It does not trust the model's positions blindly:
//   - the corners must form a real four-sided board,
//   - every stone must lie on the grid,
//   - every stone must sit close to an intersection (a stone halfway between
//     two lines means the position or the corners are wrong),
//   - no two stones may land on the same intersection.
// A failure names the stone and the reason, and is sent back to the model.

import { BLACK, SIZE, WHITE, cellLabel, emptyBoard, idx } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import type { Corners, Point, PointReading } from './reader.ts';

/**
 * A stone further than this from every intersection (in squares of the grid) is rejected.
 *
 * Measured on real pictures: correctly placed stones were up to 0.48 of a square
 * from their intersection (the corners a model gives are never exact, and photos
 * add lens distortion), wrongly placed ones 0.51 and more; halfway (0.5) could be
 * either intersection. The cut-off stays below that on purpose: a correct stone
 * that is rejected only costs another try, while a wrong one that is accepted
 * reaches the board.
 */
export const MAX_OFFSET = 0.45;
/** A stone further than this is accepted but marked for a person to check. */
export const SUSPECT_OFFSET = 0.35;

const LAST = SIZE - 1;
/** How far around the outermost lines still belongs to an intersection on them. */
const HALF_SQUARE = 0.5;

/** A place in a plane: in the picture, or on the grid, where (0, 0) is A15 and one square is 1. */
type XY = readonly [x: number, y: number];
type Mapping = (place: XY) => XY;

/** Smaller than any pivot of corners that form a board. */
const NEARLY_ZERO = 1e-12;

/** Solves the linear equations "rows × h = values" by Gauss–Jordan elimination, changing both in place. */
function solve(rows: number[][], values: number[]): number[] {
  const size = rows.length;
  for (let col = 0; col < size; col++) {
    let pivot = col;
    for (let row = col + 1; row < size; row++) {
      if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
    }
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    [values[col], values[pivot]] = [values[pivot], values[col]];
    if (Math.abs(rows[col][col]) < NEARLY_ZERO) throw new Error('degenerate corners');
    for (let row = 0; row < size; row++) if (row !== col) clearColumn(rows, values, { row, col });
  }
  return values.map((value, i) => value / rows[i][i]);
}

/** Subtracts the pivot row so often from another one that its number in the column of the pivot becomes 0. */
function clearColumn(rows: number[][], values: number[], { row, col }: { row: number; col: number }): void {
  const factor = rows[row][col] / rows[col][col];
  for (let k = col; k < rows.length; k++) rows[row][k] -= factor * rows[col][k];
  values[row] -= factor * values[col];
}

/** The homography sending the four `from` points to the four `to` points, as a function. */
export function homography(from: readonly XY[], to: readonly XY[]): Mapping {
  // Solve the 8 unknowns h0..h7 (h8 = 1) of u = (h0 x + h1 y + h2) / (h6 x + h7 y + 1), v = (h3 x + h4 y + h5) / (…).
  const rows = from.flatMap(([x, y], i) => {
    const [goalX, goalY] = to[i];
    return [
      [x, y, 1, 0, 0, 0, -goalX * x, -goalX * y],
      [0, 0, 0, x, y, 1, -goalY * x, -goalY * y],
    ];
  });
  const [h0, h1, h2, h3, h4, h5, h6, h7] = solve(rows, to.flat());
  return ([x, y]) => {
    const depth = h6 * x + h7 * y + 1;
    return [(h0 * x + h1 * y + h2) / depth, (h3 * x + h4 * y + h5) / depth];
  };
}

/** Corners as [x, y] pairs, clockwise from the top-left. */
const cornerXY = ({ topLeft, topRight, bottomRight, bottomLeft }: Corners): XY[] =>
  [topLeft, topRight, bottomRight, bottomLeft].map(([y, x]) => [x, y]);
/** The grid corners in grid coordinates (column, row), in the same order. */
const GRID_CORNERS: readonly XY[] = [
  [0, 0],
  [LAST, 0],
  [LAST, LAST],
  [0, LAST],
];

/** A board smaller than a tenth of the picture (0–1000) each way is a single square, or a mistake. */
const SMALLEST_AREA = 100 * 100;

/** What is wrong with the corners, or null if they form a convex, clockwise four-sided shape of a reasonable size. */
export function cornersProblem(found: Corners): string | null {
  const corners = cornerXY(found);
  const after = (i: number) => corners[i % corners.length];
  const turns = corners.map(([ax, ay], i) => {
    const [bx, by] = after(i + 1);
    const [cx, cy] = after(i + 2);
    return (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
  });
  // y grows downwards in pictures, so clockwise on screen means positive turns here
  if (!turns.every((turn) => turn > 0)) {
    return 'The four corners do not form a board: going top-left → top-right → bottom-right → bottom-left they must go round the grid without crossing. Check which corner is which.';
  }
  const doubleArea = corners.reduce((sum, [ax, ay], i) => {
    const [bx, by] = after(i + 1);
    return sum + ax * by - bx * ay;
  }, 0);
  if (doubleArea / 2 < SMALLEST_AREA) {
    return 'The four corners enclose a very small area. They must be the corners of the whole 15×15 grid, not of one square.';
  }
  return null;
}

/** Picture position → grid coordinates (column, row), from 0 to 14 on the grid. */
export function pictureToGrid(corners: Corners): (point: Point) => XY {
  const toGrid = homography(cornerXY(corners), GRID_CORNERS);
  return ([y, x]) => toGrid([x, y]);
}

/** Grid coordinates (column, row) → picture position [y, x]: to draw the grid the model found, over the picture. */
export function gridToPicture(corners: Corners): (col: number, row: number) => Point {
  const toPicture = homography(GRID_CORNERS, cornerXY(corners));
  return (col, row) => {
    const [x, y] = toPicture([col, row]);
    return [y, x];
  };
}

/** A stone of an accepted reading, on its intersection. */
export interface PlacedStone {
  color: Player;
  /** where the model pointed, [y, x] 0–1000 */
  point: Point;
  /** the intersection it was put on */
  cell: number;
  /** distance from that intersection, in squares of the grid */
  offset: number;
}

/** Result of gate 2: the board and its stones (with the ones to check), or why the stones cannot be placed. */
export type Gate2 =
  { ok: true; board: number[]; stones: PlacedStone[]; suspects: number[] } | { ok: false; errors: string[] };

/** A point as the model writes it, for an answer to the model. */
const where = ([y, x]: Point) => `[${Math.round(y)}, ${Math.round(x)}]`;
/** Does a column or row belong to an intersection of the grid? */
const isOnGrid = (coordinate: number) => coordinate > -HALF_SQUARE && coordinate < LAST + HALF_SQUARE;

/** Puts the stones of one reading on their intersections, and remembers which are taken. */
class StonePlacer {
  readonly stones: PlacedStone[] = [];
  readonly errors: string[] = [];
  private readonly toGrid: (point: Point) => XY;

  constructor(toGrid: (point: Point) => XY) {
    this.toGrid = toGrid;
  }

  /** Adds the stone to `stones`, or the reason why it has no place to `errors`. */
  place(color: Player, point: Point): void {
    const [x, y] = this.toGrid(point);
    const [col, row] = [Math.round(x), Math.round(y)];
    const stone: PlacedStone = { color, point, cell: idx(row, col), offset: Math.hypot(x - col, y - row) };
    const error = isOnGrid(x) && isOnGrid(y) ? this.problemOf(stone) : this.outside(stone);
    if (error) this.errors.push(error);
    else this.stones.push(stone);
  }

  /** The error for a stone that is not on the grid. */
  private outside(stone: PlacedStone): string {
    return `The ${this.name(stone)} is outside the grid. Leave out stones that are not on the grid, or check the corners.`;
  }

  /** Why a stone on the grid cannot stay where it is, or null. */
  private problemOf(stone: PlacedStone): string | null {
    const label = cellLabel(stone.cell);
    if (stone.offset > MAX_OFFSET) {
      return (
        `The ${this.name(stone)} is between intersections (the nearest is ${label}, ${stone.offset.toFixed(2)} of a square away). ` +
        'Stones sit exactly on intersections: check where this stone is, and whether the corners are the corners of the grid.'
      );
    }
    const other = this.stones.find(({ cell }) => cell === stone.cell);
    if (other) {
      return `Two stones were given for the same intersection ${label} (at ${where(other.point)} and ${where(stone.point)}). Each stone must be listed once.`;
    }
    return null;
  }

  /** What an error calls a stone. */
  private name({ color, point }: PlacedStone): string {
    return `${color === BLACK ? 'black' : 'white'} stone at ${where(point)}`;
  }
}

/** Gate 2: put every stone on an intersection, or explain why that is not possible. */
export function placeStones({ corners, black, white }: PointReading): Gate2 {
  const problem = cornersProblem(corners);
  if (problem) return { ok: false, errors: [problem] };
  let placer: StonePlacer;
  try {
    placer = new StonePlacer(pictureToGrid(corners));
  } catch {
    return { ok: false, errors: ['The four corners do not form a board (three of them lie on one line).'] };
  }
  for (const point of black) placer.place(BLACK, point);
  for (const point of white) placer.place(WHITE, point);
  const { stones, errors } = placer;
  if (errors.length) return { ok: false, errors };

  const board = emptyBoard();
  for (const { cell, color } of stones) board[cell] = color;
  const suspects = stones
    .filter(({ offset }) => offset > SUSPECT_OFFSET)
    .map(({ cell }) => cell)
    .sort((a, b) => a - b);
  return { ok: true, board, stones, suspects };
}
