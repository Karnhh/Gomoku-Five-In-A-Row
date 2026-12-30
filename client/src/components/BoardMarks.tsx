// Everything that is drawn on the points of a board.
import { WIN_LENGTH } from '@gomoku/shared/rules';
import type { Board } from '@gomoku/shared/rules';
import { cx } from '../cx.ts';
import { isLightStone, stoneClass } from '../data/stones.ts';
import { RADIUS, xOf, yOf } from './boardGeometry.ts';

/** A suggested move, shaded by how good it is. */
export interface HeatCell {
  cell: number;
  /** 0..1, 1 = best */
  strength: number;
  /** 1 = the top suggestion; shown as a number on the point */
  rank: number;
}

/** A marker on a point: ★ where to play, ✕ where to block, or a ring around a stone to check. */
export interface Mark {
  cell: number;
  kind: 'key' | 'block' | 'suspect';
}

interface StoneProps {
  cell: number;
  /** the player's number */
  color: number;
  state?: string;
  text?: string;
}

/** A stone, which can carry a short text. */
export const Stone = ({ cell, color, state, text }: StoneProps) => (
  <g className={cx('stone', stoneClass(color), state)}>
    <circle cx={xOf(cell)} cy={yOf(cell)} r={RADIUS.stone} />
    {text && (
      <text x={xOf(cell)} y={yOf(cell)} className="stone-text">
        {text}
      </text>
    )}
  </g>
);

/** Only the best suggestions get their number; the shades of the others are enough. */
const NUMBERED_RANKS = 5;
/** The opacity of the worst suggestion, and what the best one has on top of it. */
const FAINTEST = 0.18;
const MORE_FOR_THE_BEST = 0.7;

/** A suggested move. */
export const Heat = ({ cell, strength, rank }: HeatCell) => (
  <g className={cx('heat', rank === 1 && 'top')}>
    <circle
      cx={xOf(cell)}
      cy={yOf(cell)}
      r={RADIUS.heat}
      style={{ opacity: FAINTEST + MORE_FOR_THE_BEST * strength }}
    />
    {rank <= NUMBERED_RANKS && (
      <text x={xOf(cell)} y={yOf(cell)}>
        {rank}
      </text>
    )}
  </g>
);

/** The sign of a mark. */
export const MarkSign = ({ cell, kind }: Mark) => (
  <g className={cx('mark', kind)}>
    <circle cx={xOf(cell)} cy={yOf(cell)} r={RADIUS.mark} />
    {kind !== 'suspect' && (
      <text x={xOf(cell)} y={yOf(cell)}>
        {kind === 'key' ? '★' : '✕'}
      </text>
    )}
  </g>
);

/** The line through the stones that won. */
export function Victory({ line }: { line: readonly number[] }) {
  if (line.length < WIN_LENGTH) return null;
  const [first, last] = [line[0], line[line.length - 1]];
  return <line className="victory" pathLength="1" x1={xOf(first)} y1={yOf(first)} x2={xOf(last)} y2={yOf(last)} />;
}

interface LastMoveProps {
  cell: number;
  board: Board;
  /** a ring around the stone leaves its number readable */
  isRing: boolean;
}

/** Shows which stone was placed last. */
export const LastMove = ({ cell, board, isRing }: LastMoveProps) => (
  <circle
    className={cx('last-mark', isLightStone(board[cell]) ? 'on-white' : 'on-black', isRing && 'ring')}
    cx={xOf(cell)}
    cy={yOf(cell)}
    r={isRing ? RADIUS.lastRing : RADIUS.lastDot}
  />
);
