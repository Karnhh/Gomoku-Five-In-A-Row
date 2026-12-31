// The grid that is drawn over a picture of a board.
import { SIZE } from '@gomoku/shared/rules';

interface Props {
  /** where the crossing of a column and a row is in the drawing */
  at: (col: number, row: number) => { x: number; y: number };
  className?: string;
}

const LAST = SIZE - 1;

/** The lines of a board seen in a picture, from whatever side it was taken. */
export function GridLines({ at, className }: Props) {
  return Array.from({ length: SIZE }, (_, i) => {
    const ends = [
      [at(0, i), at(LAST, i)],
      [at(i, 0), at(i, LAST)],
    ];
    return (
      <g key={i} className={className}>
        {ends.map(([from, to], k) => (
          <line key={k} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
        ))}
      </g>
    );
  });
}
