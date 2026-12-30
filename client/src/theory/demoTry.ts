// What one answer of the stand-in model says about the made-up photo, worked out again for the drawing.
import { MAX_OFFSET, MOCK_BOARD, SUSPECT_OFFSET, parseReading, pictureToGrid } from '@gomoku/ai/neuro-symbolic';
import type { Attempt, Corners, Point } from '@gomoku/ai/neuro-symbolic';
import { ALL_CELLS, BLACK, EMPTY, WHITE, idx, inBounds } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';

/** A stone where the model pointed. */
interface PointedStone {
  point: Point;
  color: Player;
  /** the nearest crossing, or null outside the board */
  cell: number | null;
  /** how far it is from there, in squares */
  offset: number;
}

/** One answer of the model, sorted by what the gates will say. */
export interface DemoTry {
  corners: Corners;
  stones: PointedStone[];
  /** too far from any crossing */
  far: PointedStone[];
  /** a little off, for a person to check */
  near: PointedStone[];
  /** cells with a stone that the model did not point at */
  missing: number[];
}

/** Null if the answer does not have the agreed shape. */
export function readTry({ raw }: Attempt): DemoTry | null {
  const answer = parseReading(raw);
  if (!answer.ok) return null;
  const { corners, black, white } = answer.reading;
  const toGrid = pictureToGrid(corners);
  const place = (point: Point, color: Player): PointedStone => {
    const [x, y] = toGrid(point);
    const [col, row] = [Math.round(x), Math.round(y)];
    return {
      point,
      color,
      cell: inBounds(row, col) ? idx(row, col) : null,
      offset: Math.hypot(x - col, y - row),
    };
  };
  const stones = [...black.map((point) => place(point, BLACK)), ...white.map((point) => place(point, WHITE))];
  const seen = new Set(stones.map(({ cell }) => cell));
  return {
    corners,
    stones,
    far: stones.filter(({ offset }) => offset > MAX_OFFSET),
    near: stones.filter(({ offset }) => offset > SUSPECT_OFFSET && offset <= MAX_OFFSET),
    missing: ALL_CELLS.filter((cell) => MOCK_BOARD[cell] !== EMPTY && !seen.has(cell)),
  };
}
