// The 15×15 board as an SVG: stones, the last move, the winning line, advice
// heat, marks and ghost stones. It can be played with a mouse, a finger, a pen
// or the keyboard, and every point has a text label for screen readers.
import { memo, useState } from 'react';
import { ALL_CELLS, EMPTY, cellLabel, isPlayer } from '@gomoku/shared/rules';
import type { Board as BoardData } from '@gomoku/shared/rules';
import { cx } from '../cx.ts';
import type { View } from '../data/positions.ts';
import { stoneName } from '../data/stones.ts';
import { useLang } from '../i18n/index.tsx';
import { RADIUS, viewBoxOf, xOf, yOf } from './boardGeometry.ts';
import { BoardGrid } from './BoardGrid.tsx';
import { Heat, LastMove, MarkSign, Stone, Victory } from './BoardMarks.tsx';
import type { HeatCell, Mark } from './BoardMarks.tsx';
import { BoardPoints } from './BoardPoints.tsx';
import { useBoardKeys } from './useBoardKeys.ts';

export type { HeatCell, Mark } from './BoardMarks.tsx';

/** `color` is the player number: 1 black, 2 white, 3–8 the colors of a 3–8 player game. */
export interface Ghost {
  cell: number;
  color: number;
  /** written on the stone, such as a move number */
  text?: string;
}

/** What a board shows, and what a tap on it does. */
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
  /** a part of the board, for small diagrams */
  view?: View;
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

/** The board itself; the page uses it through memo(), see below. */
function Board(props: Props) {
  const { t } = useLang();
  const { board, onPlay, lastMove, pending, view, clickOccupied = false, hoverColor, stoneNumbers } = props;
  const { coords = true, label = t('common.board') } = props;
  const isOpen = (cell: number) => board[cell] === EMPTY || clickOccupied;
  const keys = useBoardKeys({
    start: lastMove,
    view,
    onChoose: onPlay && ((cell) => isOpen(cell) && onPlay(cell)),
  });
  const [hover, setHover] = useState<number | null>(null);
  const hovered = hover !== null && board[hover] === EMPTY && pending?.cell !== hover ? hover : null;
  const looks = cx('goban', onPlay && 'playable', !!hoverColor && 'ghosting', stoneNumbers && 'numbered');

  // One element whether it can be played or not: another one would lose the keyboard's focus at every turn.
  const playable = onPlay && {
    role: 'application',
    'aria-label': t('common.boardKeys', { label }),
    tabIndex: 0,
    onKeyDown: keys.onKeyDown,
  };
  return (
    <>
      <svg
        className={looks}
        viewBox={viewBoxOf(view)}
        role="img"
        aria-label={label}
        onPointerDown={keys.hide}
        onBlur={keys.hide}
        {...playable}
      >
        <BoardGrid coords={coords && !view} />
        <Stones {...props} />
        {onPlay && <Pointed hovered={hovered} hoverColor={hoverColor} focus={keys.focus} />}
        {props.marks?.map((mark) => (
          <MarkSign key={mark.cell} {...mark} />
        ))}
        {onPlay && <BoardPoints cells={ALL_CELLS.filter(isOpen)} onPlay={onPlay} onHover={setHover} />}
      </svg>
      {onPlay && <Announcements board={board} lastMove={lastMove} focus={keys.focus} stoneNumbers={stoneNumbers} />}
    </>
  );
}

/** The point under the mouse or the Pencil, and the one the keyboard is on. */
function Pointed({
  hovered,
  hoverColor,
  focus,
}: Pick<Props, 'hoverColor'> & Record<'hovered' | 'focus', number | null>) {
  return (
    <>
      {!!hoverColor && hovered !== null && (
        <Stone key={`hover-${hovered}`} cell={hovered} color={hoverColor} state="hover-ghost" />
      )}
      {focus !== null && <circle className="kbd-focus" cx={xOf(focus)} cy={yOf(focus)} r={RADIUS.focus} />}
    </>
  );
}

/** Everything the game or the page has put on the board. */
function Stones({ board, dots, heat, winLine, lastMove, ghosts, pending, stoneNumbers }: Props) {
  const stateOf = (cell: number) => {
    if (winLine?.includes(cell)) return 'win';
    return cell === lastMove ? 'placed' : undefined;
  };
  return (
    <>
      {dots?.map((cell) => (
        <circle key={cell} className="goban-dot" cx={xOf(cell)} cy={yOf(cell)} r={RADIUS.dot} />
      ))}
      {heat?.map((suggestion) => (
        <Heat key={suggestion.cell} {...suggestion} />
      ))}
      {ALL_CELLS.filter((cell) => board[cell] !== EMPTY).map((cell) => (
        <Stone
          key={cell}
          cell={cell}
          color={board[cell]}
          state={stateOf(cell)}
          text={stoneNumbers ? String(board[cell]) : undefined}
        />
      ))}
      {winLine && <Victory key={winLine.join('-')} line={winLine} />}
      {lastMove != null && board[lastMove] !== EMPTY && (
        <LastMove cell={lastMove} board={board} isRing={!!stoneNumbers} />
      )}
      {ghosts?.map(({ cell, color, text }) => (
        <Stone key={cell} cell={cell} color={color} state="ghost" text={text} />
      ))}
      {pending && <Stone cell={pending.cell} color={pending.color} state="pending" />}
    </>
  );
}

/** For those who hear the board: the last move, and the point the keyboard is on. */
function Announcements({ board, lastMove, focus, stoneNumbers }: Props & { focus: number | null }) {
  const { t, lang } = useLang();
  const describe = (cell: number) => {
    const point = cellLabel(cell);
    const player = board[cell];
    if (player === EMPTY) return t('common.pointEmpty', { point });
    const color = t(stoneName(player)).toLocaleLowerCase(lang);
    // black and white are enough of a name in a game of two
    return isPlayer(player) && !stoneNumbers
      ? t('common.pointStone', { point, color })
      : t('common.pointPlayerStone', { point, color, player });
  };
  return (
    <>
      <span className="sr-only" aria-live="polite">
        {lastMove != null && board[lastMove] !== EMPTY && describe(lastMove)}
      </span>
      {focus !== null && (
        <span className="sr-only" aria-live="polite">
          {describe(focus)}
        </span>
      )}
    </>
  );
}

/** The board, drawn again only when something it shows changes (not on every clock tick of the page around it). */
export default memo(Board);
