// The 15×15 board as an SVG: stones, the last move, the winning line, advice
// heat, marks and ghost stones. It can be played with a mouse, a finger, a pen
// or the keyboard, and every point has a text label for screen readers.
import { memo, useRef, useState } from 'react';
import { CELLS, SIZE, cellLabel, colOf, rowOf } from '@gomoku/shared/rules';
import type { Board as BoardData } from '@gomoku/shared/rules';
import { isLightStone, stoneClass, stoneName } from '../data/stones.ts';
import { useLang } from '../i18n/index.tsx';

/** Distance between two lines, in SVG units. */
const STEP = 32;
/** Margin around the grid, room for the coordinates. */
const PAD = 30;
/** Width and height of the whole drawing. */
const FULL = PAD * 2 + STEP * (SIZE - 1);
/** The five marked points (row, column). */
const STARS = [
  [3, 3],
  [3, 11],
  [7, 7],
  [11, 3],
  [11, 11],
];
const COLS = 'ABCDEFGHIJKLMNO';

const x = (cell: number) => PAD + colOf(cell) * STEP;
const y = (cell: number) => PAD + rowOf(cell) * STEP;

/** A suggested move, shaded by how good it is. */
export interface HeatCell {
  cell: number;
  /** 0..1, 1 = best */
  t: number;
  /** 1 = the top suggestion; shown as a number on the point */
  rank: number;
}
/** A marker on a point: ★ where to play, ✕ where to block, or a ring around a stone to check. */
export interface Mark {
  cell: number;
  kind: 'key' | 'block' | 'suspect';
}
/** `color` is the player number: 1 black, 2 white, 3–8 the colors of a 3–8 player game. */
export interface Ghost {
  cell: number;
  color: number;
  /** written on the stone, such as a move number */
  text?: string;
}

interface Props {
  board: BoardData;
  /** called with the cell tapped; without it the board is a picture */
  onPlay?: (cell: number) => void;
  /** marked with a dot (a ring when stone numbers are shown) */
  lastMove?: number | null;
  /** stones to highlight as the winning line */
  winLine?: number[] | null;
  /** stone waiting for a second tap to confirm */
  pending?: Ghost | null;
  /** suggested moves from the advisor */
  heat?: HeatCell[];
  marks?: Mark[];
  /** see-through stones, such as the moves of a line being explained */
  ghosts?: Ghost[];
  /** highlight these empty points (candidate moves) */
  dots?: number[];
  /** crop to [row0, col0, row1, col1] (inclusive) for small diagrams */
  view?: [number, number, number, number];
  /** show the letters and numbers around the grid (default true; never with `view`) */
  coords?: boolean;
  /** also report clicks on stones (for erasing while setting up a position) */
  clickOccupied?: boolean;
  /** accessible name of the board */
  label?: string;
  /**
   * The color a tap would place. With it, a mouse or a hovering Apple Pencil
   * shows a faint stone on the point below it (fingers never do).
   */
  hoverColor?: number | null;
  /** write each stone's player number on it (helps tell 8 colors apart) */
  stoneNumbers?: boolean;
}

function Stone({ cell, color, cls = '', text }: { cell: number; color: number; cls?: string; text?: string }) {
  return (
    <g className={`stone ${stoneClass(color)} ${cls}`}>
      <circle cx={x(cell)} cy={y(cell)} r={13.5} />
      {text && (
        <text x={x(cell)} y={y(cell)} className="stone-text">
          {text}
        </text>
      )}
    </g>
  );
}

/** Safari sometimes zooms the page on two quick taps in spite of touch-action, which moves the board
    under the next tap. A tap taken as a move has no other effect. Pinch zoom still works. */
const noZoom = (e: TouchEvent) => e.preventDefault();

function Board({
  board,
  onPlay,
  lastMove,
  winLine,
  pending,
  heat,
  marks,
  ghosts,
  dots,
  view,
  coords = true,
  clickOccupied,
  label,
  hoverColor,
  stoneNumbers,
}: Props) {
  const [hover, setHover] = useState<number | null>(null);
  // A finger's or pen's tap is taken on pointerup, not click: Safari on iOS swallows the second
  // of two quick taps (a move and its confirming tap) as a double-tap gesture, but always sends
  // the pointer events. Any click right after is skipped: once a confirmed stone takes its point
  // away, Safari moves that click to the nearest point still open, which would start a move
  // nobody tapped. A finger that moves is scrolling the page, not playing.
  const touch = useRef<{ id: number; cell: number; x: number; y: number } | null>(null);
  const tookTouchAt = useRef(-Infinity);
  // keyboard: the point in focus, moved with the arrow keys and placed with Enter or Space
  const [focus, setFocus] = useState<number>(lastMove ?? 7 * SIZE + 7);
  const [keyboard, setKeyboard] = useState(false);
  const { t, lang } = useLang();
  const pointText = (cell: number) => {
    const point = cellLabel(cell);
    const player = board[cell];
    if (!player) return t('common.pointEmpty', { point });
    const color = t(stoneName(player)).toLocaleLowerCase(lang);
    return player > 2 || stoneNumbers
      ? t('common.pointPlayerStone', { point, color, player })
      : t('common.pointStone', { point, color });
  };
  const onKey = (e: React.KeyboardEvent<SVGSVGElement>) => {
    // with Alt, Ctrl or Cmd the arrows belong to the browser, such as Back
    if (!onPlay || e.altKey || e.ctrlKey || e.metaKey) return;
    const r = Math.floor(focus / SIZE);
    const c = focus % SIZE;
    const move: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    if (move[e.key]) {
      e.preventDefault();
      const [dr, dc] = move[e.key];
      const [top, left, bottom, right] = view ?? [0, 0, SIZE - 1, SIZE - 1];
      setFocus(Math.min(bottom, Math.max(top, r + dr)) * SIZE + Math.min(right, Math.max(left, c + dc)));
      setKeyboard(true);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setKeyboard(true);
      if (board[focus] === 0 || clickOccupied) onPlay(focus);
    }
  };
  const showHover = onPlay && hoverColor && hover !== null && board[hover] === 0 && pending?.cell !== hover;
  let vb = `0 0 ${FULL} ${FULL}`;
  if (view) {
    const [r0, c0, r1, c1] = view;
    const half = STEP / 2 + 3;
    vb = `${PAD + c0 * STEP - half} ${PAD + r0 * STEP - half} ${(c1 - c0) * STEP + half * 2} ${(r1 - r0) * STEP + half * 2}`;
  }
  const lines = [];
  for (let i = 0; i < SIZE; i++) {
    const p = PAD + i * STEP;
    lines.push(<line key={`h${i}`} x1={PAD} y1={p} x2={FULL - PAD} y2={p} />);
    lines.push(<line key={`v${i}`} x1={p} y1={PAD} x2={p} y2={FULL - PAD} />);
  }
  const win = new Set(winLine ?? []);
  const cells = Array.from({ length: CELLS }, (_, i) => i);

  return (
    <>
      <svg
        className={`goban ${onPlay ? 'playable' : ''} ${hoverColor ? 'ghosting' : ''} ${stoneNumbers ? 'numbered' : ''}`}
        viewBox={vb}
        role={onPlay ? 'application' : 'img'}
        aria-label={
          onPlay ? t('common.boardKeys', { label: label ?? t('common.board') }) : (label ?? t('common.board'))
        }
        tabIndex={onPlay ? 0 : undefined}
        onKeyDown={onPlay ? onKey : undefined}
        onPointerDown={() => setKeyboard(false)}
        onBlur={() => setKeyboard(false)}
      >
        <rect className="goban-bg" x={0} y={0} width={FULL} height={FULL} rx={10} />
        <g className="goban-lines">{lines}</g>
        {STARS.map(([r, c]) => (
          <circle key={`${r}-${c}`} className="goban-star" cx={PAD + c * STEP} cy={PAD + r * STEP} r={3} />
        ))}
        {coords && !view && (
          <g className="goban-coords">
            {Array.from({ length: SIZE }, (_, i) => (
              <g key={i}>
                <text x={PAD + i * STEP} y={FULL - 8}>
                  {COLS[i]}
                </text>
                <text x={10} y={PAD + i * STEP}>
                  {SIZE - i}
                </text>
              </g>
            ))}
          </g>
        )}

        {dots?.map((cell) => (
          <circle key={cell} className="goban-dot" cx={x(cell)} cy={y(cell)} r={5} />
        ))}

        {heat?.map((h) => (
          <g key={h.cell} className={`heat ${h.rank === 1 ? 'top' : ''}`}>
            <circle cx={x(h.cell)} cy={y(h.cell)} r={12.5} style={{ opacity: 0.18 + 0.7 * h.t }} />
            {h.rank <= 5 && (
              <text x={x(h.cell)} y={y(h.cell)}>
                {h.rank}
              </text>
            )}
          </g>
        ))}

        {cells.map((cell) =>
          board[cell] ? (
            <Stone
              key={cell}
              cell={cell}
              color={board[cell]}
              cls={win.has(cell) ? 'win' : cell === lastMove ? 'placed' : ''}
              text={stoneNumbers ? String(board[cell]) : undefined}
            />
          ) : null,
        )}

        {winLine && winLine.length >= 5 && (
          <line
            className="victory"
            key={winLine.join('-')}
            pathLength="1"
            x1={x(winLine[0])}
            y1={y(winLine[0])}
            x2={x(winLine[winLine.length - 1])}
            y2={y(winLine[winLine.length - 1])}
          />
        )}
        {lastMove != null && board[lastMove] !== 0 && (
          <circle
            className={`last-mark ${isLightStone(board[lastMove]) ? 'on-white' : 'on-black'}${stoneNumbers ? ' ring' : ''}`}
            cx={x(lastMove)}
            cy={y(lastMove)}
            r={stoneNumbers ? 12 : 4}
          />
        )}

        {ghosts?.map((g) => (
          <Stone key={g.cell} cell={g.cell} color={g.color} cls="ghost" text={g.text} />
        ))}
        {pending && <Stone cell={pending.cell} color={pending.color} cls="pending" />}
        {showHover && <Stone key={`hover-${hover}`} cell={hover} color={hoverColor} cls="hover-ghost" />}
        {onPlay && keyboard && <circle className="kbd-focus" cx={x(focus)} cy={y(focus)} r={15} />}

        {marks?.map((m) => (
          <g key={m.cell} className={`mark ${m.kind}`}>
            <circle cx={x(m.cell)} cy={y(m.cell)} r={9} />
            {m.kind !== 'suspect' && (
              <text x={x(m.cell)} y={y(m.cell)}>
                {m.kind === 'key' ? '★' : '✕'}
              </text>
            )}
          </g>
        ))}

        {onPlay &&
          cells.map((cell) =>
            board[cell] === 0 || clickOccupied ? (
              <circle
                key={cell}
                className="hit"
                cx={x(cell)}
                cy={y(cell)}
                r={STEP / 2}
                onClick={() => {
                  if (performance.now() - tookTouchAt.current < 800) return;
                  onPlay(cell);
                }}
                onPointerDown={(e) => {
                  if (e.pointerType !== 'mouse') touch.current = { id: e.pointerId, cell, x: e.clientX, y: e.clientY };
                }}
                onPointerUp={(e) => {
                  const t = touch.current;
                  touch.current = null;
                  if (!t || e.pointerType === 'mouse' || t.id !== e.pointerId || t.cell !== cell) return;
                  if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10) return;
                  tookTouchAt.current = performance.now();
                  // On the circle itself: a confirmed stone removes it before touchend reaches the board.
                  e.currentTarget.addEventListener('touchend', noZoom, { once: true, passive: false });
                  onPlay(cell);
                }}
                onPointerCancel={() => {
                  touch.current = null;
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') setHover(cell);
                }}
                onPointerLeave={() => setHover((h) => (h === cell ? null : h))}
              >
                <title>{cellLabel(cell)}</title>
              </circle>
            ) : null,
          )}
      </svg>
      {onPlay && (
        <span className="sr-only" aria-live="polite">
          {lastMove != null && board[lastMove] ? pointText(lastMove) : ''}
        </span>
      )}
      {onPlay && keyboard && (
        <span className="sr-only" aria-live="polite">
          {pointText(focus)}
        </span>
      )}
    </>
  );
}

/** The board, drawn again only when something it shows changes (not on every clock tick of the page around it). */
export default memo(Board);
