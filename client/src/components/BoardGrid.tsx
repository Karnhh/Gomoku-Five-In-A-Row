// What never changes on a board: the wood, the lines, the marked points and the coordinates.
import { SIZE, idx } from '@gomoku/shared/rules';
import { FULL, PAD, atLine, xOf, yOf } from './boardGeometry.ts';

/** Four points three lines from the edges, and the one in the middle. */
const STARS = [idx(3, 3), idx(3, 11), idx(7, 7), idx(11, 3), idx(11, 11)];
const COLUMN_LETTERS = [...'ABCDEFGHIJKLMNO'];
const LINES = Array.from({ length: SIZE }, (_, line) => line);

export const BoardGrid = ({ coords }: { coords: boolean }) => (
  <>
    <rect className="goban-bg" x={0} y={0} width={FULL} height={FULL} rx={10} />
    <g className="goban-lines">
      {LINES.flatMap((line) => {
        const at = atLine(line);
        return [
          <line key={`h${line}`} x1={PAD} y1={at} x2={FULL - PAD} y2={at} />,
          <line key={`v${line}`} x1={at} y1={PAD} x2={at} y2={FULL - PAD} />,
        ];
      })}
    </g>
    {STARS.map((cell) => (
      <circle key={cell} className="goban-star" cx={xOf(cell)} cy={yOf(cell)} r={3} />
    ))}
    {coords && (
      <g className="goban-coords">
        {LINES.map((line) => (
          <g key={line}>
            <text x={atLine(line)} y={FULL - 8}>
              {COLUMN_LETTERS[line]}
            </text>
            <text x={10} y={atLine(line)}>
              {SIZE - line}
            </text>
          </g>
        ))}
      </g>
    )}
  </>
);
