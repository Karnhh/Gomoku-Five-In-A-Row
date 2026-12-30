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

/** Twice the area between two arrows: 0 if they point the same way. */
const cross = ([ax, ay]: XY, [bx, by]: XY): number => ax * by - ay * bx;

/** Three numbers that stand for the place (x / depth, y / depth). */
type Row = readonly [x: number, y: number, depth: number];

/** A perspective mapping between two planes: a 3 × 3 matrix that is applied to the column (x, y, 1). */
class Homography {
  private readonly rows: readonly [Row, Row, Row];

  private constructor(...rows: [Row, Row, Row]) {
    this.rows = rows;
  }

  /**
   * What a camera makes of a square: (0, 0), (1, 0), (1, 1) and (0, 1) go to four corners in the picture, no three of
   * which lie on one line. Without the tilts this is a parallelogram on the first, second and last corner. The tilts
   * bring the third one to its place: two equations for two numbers.
   */
  static ofSquare([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]: readonly XY[]): Homography {
    const right: XY = [x1 - x2, y1 - y2];
    const bottom: XY = [x3 - x2, y3 - y2];
    const missing: XY = [x0 - x1 + x2 - x3, y0 - y1 + y2 - y3];
    const area = cross(right, bottom);
    const tiltX = cross(missing, bottom) / area;
    const tiltY = cross(right, missing) / area;
    return new Homography(
      [x1 - x0 + tiltX * x1, x3 - x0 + tiltY * x3, x0],
      [y1 - y0 + tiltX * y1, y3 - y0 + tiltY * y3, y0],
      [tiltX, tiltY, 1],
    );
  }

  /** The mapping back. Its matrix is the adjugate: the size of a matrix does not matter, as the depth divides it away. */
  inverse(): Homography {
    const [[a0, a1, a2], [b0, b1, b2], [c0, c1, c2]] = this.rows;
    return new Homography(
      [b1 * c2 - b2 * c1, a2 * c1 - a1 * c2, a1 * b2 - a2 * b1],
      [b2 * c0 - b0 * c2, a0 * c2 - a2 * c0, a2 * b0 - a0 * b2],
      [b0 * c1 - b1 * c0, a1 * c0 - a0 * c1, a0 * b1 - a1 * b0],
    );
  }

  /** Where a place goes. */
  map([x, y]: XY): XY {
    const [toX, toY, depth] = this.rows.map((row) => row[0] * x + row[1] * y + row[2]);
    return [toX / depth, toY / depth];
  }
}

/** Corners as [x, y] pairs, clockwise from the top-left. */
const cornerXY = ({ topLeft, topRight, bottomRight, bottomLeft }: Corners): XY[] =>
  [topLeft, topRight, bottomRight, bottomLeft].map(([y, x]) => [x, y]);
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
  const toSquare = Homography.ofSquare(cornerXY(corners)).inverse();
  return ([y, x]) => {
    const [col, row] = toSquare.map([x, y]);
    return [col * LAST, row * LAST];
  };
}

/** Grid coordinates (column, row) → picture position [y, x]: to draw the grid the model found, over the picture. */
export function gridToPicture(corners: Corners): (col: number, row: number) => Point {
  const toPicture = Homography.ofSquare(cornerXY(corners));
  return (col, row) => {
    const [x, y] = toPicture.map([col / LAST, row / LAST]);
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
  const placer = new StonePlacer(pictureToGrid(corners));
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
