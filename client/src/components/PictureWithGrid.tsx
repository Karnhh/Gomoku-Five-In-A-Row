// The picture with the grid the model found, and the stones it pointed at, drawn over it.
import { gridToPicture } from '@gomoku/ai/neuro-symbolic';
import type { BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { cx } from '../cx.ts';
import { stoneClass } from '../data/stones.ts';
import { pointIn } from '../vision/pictures.ts';
import type { Picture } from '../vision/pictures.ts';
import { GridLines } from './GridLines.tsx';

/** Dots in squares of the grid, so that the picture stays visible below them; never too small to see. */
const DOT = 0.22;
const SMALLEST_DOT = 2;

interface Props {
  picture: Picture;
  result: BoardFromPicture | null;
  alt: string;
}

/** The picture and, once it has been read, the drawing over it. */
export const PictureWithGrid = ({ picture, result, alt }: Props) => (
  <div className="ns-shot">
    <img src={picture.image} alt={alt} />
    {result && <Overlay picture={picture} result={result} />}
  </div>
);

/** The grid and the stones, in the coordinates of the picture. */
function Overlay({ picture, result }: { picture: Picture; result: BoardFromPicture }) {
  const { corners, stones } = result.reading;
  if (!corners) return null;
  const crossing = gridToPicture(corners);
  const at = (col: number, row: number) => pointIn(picture, crossing(col, row));
  const [first, second] = [at(0, 0), at(1, 0)];
  const radius = Math.max(SMALLEST_DOT, Math.hypot(second.x - first.x, second.y - first.y) * DOT);
  return (
    <svg viewBox={`0 0 ${picture.width} ${picture.height}`} aria-hidden="true">
      <GridLines at={at} />
      {stones.map(({ cell, color, point }) => {
        const { x, y } = pointIn(picture, point);
        return (
          <g key={cell}>
            {result.suspects.includes(cell) && <circle className="ns-suspect" cx={x} cy={y} r={radius * 2} />}
            <circle className={cx('ns-dot', stoneClass(color))} cx={x} cy={y} r={radius} />
          </g>
        );
      })}
    </svg>
  );
}
