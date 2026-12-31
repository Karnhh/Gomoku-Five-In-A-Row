// The page of a game, on this device or online: the board, and beside it everything about the game.
import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import { Clock } from './Clock.tsx';
import { StoneChip } from './StoneChip.tsx';
import { fitBoard } from './fitBoard.ts';

interface LayoutProps {
  /** the board, and what lies over it */
  board: ReactNode;
  children: ReactNode;
  /** a dialog */
  over?: ReactNode;
}

/** The board on one side, and everything else on the other or below. */
export function GameLayout({ board, children, over }: LayoutProps) {
  const { t } = useLang();
  return (
    <main className="page play-page" ref={fitBoard}>
      <h1 className="sr-only">{t('common.play')}</h1>
      <div className="play-layout">
        <div className="play-board">{board}</div>
        <aside className="play-side">{children}</aside>
      </div>
      {over}
    </main>
  );
}

interface CardProps {
  /** also the color of their stones */
  player: number;
  /** one of three to eight players: narrow cards then show the number on the stone */
  isSeat?: boolean;
  name: ReactNode;
  /** under the name */
  note: ReactNode;
  isActive: boolean;
  isWinner: boolean;
  /** more states for the styles, such as 'out' */
  states?: readonly (string | false)[];
  /** ready or not, before a game */
  mark?: ReactNode;
  /** ms left; null without a clock */
  clock: number | null;
}

/** A player: the stone, the name, a word about them, and their clock. */
export function PlayerCard(card: CardProps) {
  const { player, isSeat = false, name, note, isActive, isWinner, states = [], mark, clock } = card;
  return (
    <div
      role={isSeat ? 'listitem' : undefined}
      className={cx('player', isActive && 'active', isWinner && 'winner', ...states)}
    >
      <StoneChip player={player} numbered={isSeat} />
      {isSeat && mark}
      <div className="player-info">
        <b>{name}</b>
        <span className="muted small">{note}</span>
      </div>
      {!isSeat && mark}
      {clock !== null && <Clock ms={clock} />}
    </div>
  );
}

interface SeatsProps {
  players: number;
  isTimed: boolean;
  /** in an online room, where a seat can be empty or its player away */
  isRoom?: boolean;
  /** see useCardNames */
  measure: (list: HTMLElement | null) => void;
  children: ReactNode;
}

/** The cards of three to eight players, in two rows. */
export function SeatCards({ players, isTimed, isRoom, measure, children }: SeatsProps) {
  return (
    <div
      ref={measure}
      className={cx('players multi', isRoom && 'room', `n${players}`, isTimed && 'timed')}
      style={{ '--n': players, '--half': Math.ceil(players / 2) } as CSSProperties}
      role="list"
    >
      {children}
    </div>
  );
}

/** Whose turn it is, or how the game ended. */
export function StatusLine({ isOver, children }: { isOver: boolean; children: ReactNode }) {
  return (
    <div className={cx('status', isOver && 'over')} role="status" aria-live="polite">
      {children}
    </div>
  );
}
