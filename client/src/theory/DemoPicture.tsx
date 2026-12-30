// A made-up photo of a board, taken a little from the side, with what the model pointed at drawn over it.
import { MOCK_BOARD, MOCK_CORNERS, gridToPicture } from '@gomoku/ai/neuro-symbolic';
import type { Corners, Point } from '@gomoku/ai/neuro-symbolic';
import { ALL_CELLS, EMPTY, SIZE, colOf, rowOf } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { GridLines } from '../components/GridLines.tsx';
import { cx } from '../cx.ts';
import { stoneClass } from '../data/stones.ts';

/** What the model saw. */
export interface Overlay {
  corners: Corners;
  stones: readonly { point: Point; color: Player }[];
  /** pointed at a place where no stone can be */
  bad: readonly Point[];
  /** a little off: for a person to check */
  suspect: readonly Point[];
  /** stones the model did not see */
  missing: readonly number[];
}

/** Sizes in squares of the grid. */
const STONE = 0.43;
const DOT = 0.17;
const RING = 0.75;
/** The wood reaches a little further than the lines. */
const EDGE = 0.8;
/** The width of the square on a corner, in the units of the drawing. */
const CORNER_MARK = 18;

/** From the way the model gives points to that of the drawing. */
const xy = ([y, x]: Point) => ({ x, y });
/** Where the crossings are in the photo, and how wide a square is. */
const crossing = gridToPicture(MOCK_CORNERS);
const photo = (col: number, row: number) => xy(crossing(col, row));
const atCell = (cell: number) => photo(colOf(cell), rowOf(cell));
const SQUARE = Math.hypot(photo(1, 0).x - photo(0, 0).x, photo(1, 0).y - photo(0, 0).y);

/** The outline of the board. */
const [NEAR, FAR] = [-EDGE, SIZE - 1 + EDGE];
const WOOD = [photo(NEAR, NEAR), photo(FAR, NEAR), photo(FAR, FAR), photo(NEAR, FAR)]
  .map(({ x, y }) => `${x},${y}`)
  .join(' ');

/** A circle around a point, so many squares wide. */
const Dot = ({ at: { x, y }, size, look }: { at: { x: number; y: number }; size: number; look: string }) => (
  <circle className={look} cx={x} cy={y} r={SQUARE * size} />
);

/** The photo, and what the model pointed at if `overlay` is given. */
export const DemoPicture = ({ overlay, label }: { overlay?: Overlay; label: string }) => (
  <svg className="ns-demo-pic" viewBox="0 0 1000 1000" role="img" aria-label={label}>
    <rect className="table" width="1000" height="1000" />
    <polygon className="wood" points={WOOD} />
    <GridLines at={photo} className="pline" />
    {ALL_CELLS.filter((cell) => MOCK_BOARD[cell] !== EMPTY).map((cell) => (
      <Dot key={cell} at={atCell(cell)} size={STONE} look={cx('pstone', stoneClass(MOCK_BOARD[cell]))} />
    ))}
    {overlay && <OverlayMarks {...overlay} />}
  </svg>
);

/** The grid the model found, the stones it pointed at, and rings around its mistakes. */
function OverlayMarks({ corners, stones, bad, suspect, missing }: Overlay) {
  const crossingByModel = gridToPicture(corners);
  return (
    <g>
      <GridLines at={(col, row) => xy(crossingByModel(col, row))} className="grid" />
      {Object.values(corners).map((corner: Point, i) => {
        const { x, y } = xy(corner);
        const half = CORNER_MARK / 2;
        return <rect key={i} className="corner" x={x - half} y={y - half} width={CORNER_MARK} height={CORNER_MARK} />;
      })}
      {missing.map((cell) => (
        <Dot key={`m${cell}`} at={atCell(cell)} size={RING} look="bad dashed" />
      ))}
      {stones.map(({ point, color }, i) => (
        <Dot key={i} at={xy(point)} size={DOT} look={cx('pt', stoneClass(color))} />
      ))}
      {bad.map((point, i) => (
        <Dot key={`b${i}`} at={xy(point)} size={RING} look="bad" />
      ))}
      {suspect.map((point, i) => (
        <Dot key={`s${i}`} at={xy(point)} size={RING} look="sus" />
      ))}
    </g>
  );
}
