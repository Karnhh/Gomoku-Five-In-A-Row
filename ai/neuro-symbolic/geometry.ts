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

import { CELLS, SIZE, cellLabel } from '@gomoku/shared/rules';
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

/** The homography sending the four `from` points to the four `to` points, as a function. */
export function homography(
  from: [number, number][],
  to: [number, number][],
): (p: [number, number]) => [number, number] {
  // Solve the 8 unknowns h0..h7 (h8 = 1) of u = (h0 x + h1 y + h2) / (h6 x + h7 y + 1), v = (h3 x + h4 y + h5) / (…).
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = from[i];
    const [u, v] = to[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let r = col + 1; r < 8; r++) if (Math.abs(A[r][col]) > Math.abs(A[pivot][col])) pivot = r;
    [A[col], A[pivot]] = [A[pivot], A[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    if (Math.abs(A[col][col]) < 1e-12) throw new Error('degenerate corners');
    for (let r = 0; r < 8; r++) {
      if (r === col) continue;
      const f = A[r][col] / A[col][col];
      for (let k = col; k < 8; k++) A[r][k] -= f * A[col][k];
      b[r] -= f * b[col];
    }
  }
  const h = b.map((v, i) => v / A[i][i]);
  return ([x, y]) => {
    const w = h[6] * x + h[7] * y + 1;
    return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
  };
}

/** Corners as [x, y] pairs, clockwise from the top-left. */
const cornerXY = (c: Corners): [number, number][] =>
  [c.topLeft, c.topRight, c.bottomRight, c.bottomLeft].map(([y, x]) => [x, y]);
/** The grid corners in grid coordinates (column, row), in the same order. */
const GRID_CORNERS: [number, number][] = [
  [0, 0],
  [LAST, 0],
  [LAST, LAST],
  [0, LAST],
];

/** Do the corners form a convex, clockwise four-sided shape of a reasonable size? */
export function cornersProblem(c: Corners): string | null {
  const p = cornerXY(c);
  let area = 0;
  const turns: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = p[i];
    const [bx, by] = p[(i + 1) % 4];
    const [cx, cy] = p[(i + 2) % 4];
    area += ax * by - bx * ay;
    turns.push((bx - ax) * (cy - by) - (by - ay) * (cx - bx));
  }
  area /= 2;
  // y grows downwards in pictures, so clockwise on screen means positive turns here
  if (!turns.every((t) => t > 0)) {
    return 'The four corners do not form a board: going top-left → top-right → bottom-right → bottom-left they must go round the grid without crossing. Check which corner is which.';
  }
  if (area < 100 * 100) {
    return 'The four corners enclose a very small area. They must be the corners of the whole 15×15 grid, not of one square.';
  }
  return null;
}

/** Picture position → grid coordinates (column, row), from 0 to 14 on the grid. */
export function pictureToGrid(c: Corners): (p: Point) => [number, number] {
  const toGrid = homography(cornerXY(c), GRID_CORNERS);
  return ([y, x]) => toGrid([x, y]);
}

/** Grid coordinates (column, row) → picture position [y, x]: to draw the grid the model found, over the picture. */
export function gridToPicture(c: Corners): (col: number, row: number) => Point {
  const toPicture = homography(GRID_CORNERS, cornerXY(c));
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

const where = (p: Point) => `[${Math.round(p[0])}, ${Math.round(p[1])}]`;
const colourName = (c: Player) => (c === 1 ? 'black' : 'white');

/** Gate 2: put every stone on an intersection, or explain why that is not possible. */
export function placeStones(reading: PointReading): Gate2 {
  const bad = cornersProblem(reading.corners);
  if (bad) return { ok: false, errors: [bad] };
  let toGrid: (p: Point) => [number, number];
  try {
    toGrid = pictureToGrid(reading.corners);
  } catch {
    return { ok: false, errors: ['The four corners do not form a board (three of them lie on one line).'] };
  }

  const errors: string[] = [];
  const stones: PlacedStone[] = [];
  const byCell = new Map<number, PlacedStone>();
  const all: [Player, Point][] = [
    ...reading.black.map((p) => [1, p] as [Player, Point]),
    ...reading.white.map((p) => [2, p] as [Player, Point]),
  ];
  for (const [color, point] of all) {
    const [u, v] = toGrid(point);
    if (!(u > -0.5 && u < LAST + 0.5 && v > -0.5 && v < LAST + 0.5)) {
      errors.push(
        `The ${colourName(color)} stone at ${where(point)} is outside the grid. Leave out stones that are not on the grid, or check the corners.`,
      );
      continue;
    }
    const col = Math.round(u);
    const row = Math.round(v);
    const cell = row * SIZE + col;
    const offset = Math.hypot(u - col, v - row);
    if (offset > MAX_OFFSET) {
      errors.push(
        `The ${colourName(color)} stone at ${where(point)} is between intersections (the nearest is ${cellLabel(cell)}, ${offset.toFixed(2)} of a square away). ` +
          'Stones sit exactly on intersections: check where this stone is, and whether the corners are the corners of the grid.',
      );
      continue;
    }
    const other = byCell.get(cell);
    if (other) {
      errors.push(
        `Two stones were given for the same intersection ${cellLabel(cell)} (at ${where(other.point)} and ${where(point)}). Each stone must be listed once.`,
      );
      continue;
    }
    const stone = { color, point, cell, offset };
    byCell.set(cell, stone);
    stones.push(stone);
  }
  if (errors.length) return { ok: false, errors };

  const board = new Array<number>(CELLS).fill(0);
  for (const s of stones) board[s.cell] = s.color;
  const suspects = stones
    .filter((s) => s.offset > SUSPECT_OFFSET)
    .map((s) => s.cell)
    .sort((a, b) => a - b);
  return { ok: true, board, stones, suspects };
}
