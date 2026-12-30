// Home page with a replay of a short game and links to the main sections.
import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { boardFromMoves, cellsOf } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import { Lines } from '../components/Lines.tsx';
import { Icon } from '../components/Studio.tsx';
import { cx } from '../cx.ts';
import type { View } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';
import { reducedMotion } from '../reducedMotion.ts';
import { resolveScene, type ScenePreview } from '../scenery/calendar.ts';
import { useLocalDay, useReducedMotion, useScenery } from '../scenery/preferences.ts';
import { useCornerRoom } from '../scenery/room.ts';
import { Scenery } from '../scenery/Scenery.tsx';

/** A short replay, ending with Black's diagonal five. */
const MOVES = cellsOf('H8 H9 G9 I7 I9 J9 J10 K11 G8 F8 H7 H6 I8 J8 H10 G10 F6 F9 G6 E6 G7');
const WINNING_FIVE = cellsOf('F6 G7 H8 I9 J10');
/** The board after each move. */
const FRAMES = MOVES.map((_, i) => boardFromMoves(MOVES.slice(0, i + 1)));
/** The last step of the replay. */
const LAST = MOVES.length - 1;
/** The visitor comes in the middle of the game; after its end it goes on from an early position. */
const FIRST_SHOWN = 14;
const AFTER_THE_END = 9;
/** How long a move is on show, and how long the end of the game. */
const MOVE_MS = 1550;
const END_MS = 3600;
/** The part of the board that the game needs. */
const PART: View = [2, 2, 12, 12];

/** For useSyncExternalStore: hears when the page is hidden or shown. Returns a function that ends it. */
function subscribeToVisibility(listener: () => void) {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
}

/** The step of the replay. It stands still while the page is hidden. */
function useReplay() {
  const isHidden = useSyncExternalStore(subscribeToVisibility, () => document.hidden);
  const [step, setStep] = useState(FIRST_SHOWN);
  const [isRunning, setIsRunning] = useState(() => !reducedMotion.matches);
  useEffect(() => {
    const pause = () => {
      if (reducedMotion.matches) setIsRunning(false);
    };
    reducedMotion.addEventListener('change', pause);
    return () => reducedMotion.removeEventListener('change', pause);
  }, []);
  useEffect(() => {
    if (!isRunning || isHidden) return;
    const isEnd = step === LAST;
    const timer = setTimeout(() => setStep(isEnd ? AFTER_THE_END : step + 1), isEnd ? END_MS : MOVE_MS);
    return () => clearTimeout(timer);
  }, [isRunning, step, isHidden]);
  return { step, isRunning, isMoving: isRunning && !isHidden, toggle: () => setIsRunning(!isRunning) };
}

/** Pauses the replay and scenery together when the user requests reduced motion. */
export default function Home({ preview, children }: { preview?: ScenePreview; children?: ReactNode }) {
  const prefs = useScenery();
  const isReduced = useReducedMotion();
  const { season, festival } = resolveScene(useLocalDay(), prefs, preview);
  const landing = useRef<HTMLElement>(null);
  const welcome = useRef<HTMLDivElement>(null);
  useCornerRoom(landing, welcome);
  const replay = useReplay();
  return (
    <main
      ref={landing}
      className={cx('landing', !replay.isMoving && 'paused')}
      data-season={season}
      data-festival={festival}
      data-still={isReduced || !prefs.motion || undefined}
    >
      <Scenery key={festival ?? season} season={season} festival={festival} />
      <div className="start-grid">
        <div className="welcome" ref={welcome}>
          <Welcome />
          {children}
        </div>
        <Showcase replay={replay} />
      </div>
    </main>
  );
}

/** The smallest font size of the line under the name of the site. */
const SMALLEST_TAGLINE_PX = 15;

/** The name of the site, a line about it, and the ways into it. */
function Welcome() {
  const { t } = useLang();
  // The translator sets these line breaks by hand. The same arrays are kept across replay frames, so
  // only a change of language measures them again.
  const tagline = useMemo(
    () => ({ wide: t('home.tagline').split('\n'), narrow: t('home.taglineNarrow').split('\n') }),
    [t],
  );
  return (
    <>
      <div className="eyebrow">{t('home.fiveInRow')}</div>
      <h1>
        Gomoku<span>.</span>
      </h1>
      <Lines className="tagline" {...tagline} min={SMALLEST_TAGLINE_PX} />
      <div className="launch">
        <Link className="btn primary big" to="/play">
          <Icon name="play" />
          {t('home.playNow')}
          <Icon name="arrow" />
        </Link>
        <Link className="btn big" to="/analyze">
          <Icon name="analyze" />
          {t('common.analyze')}
        </Link>
        <Link className="btn big" to="/theory">
          <Icon name="learn" />
          {t('common.learn')}
        </Link>
      </div>
    </>
  );
}

/** The replay on its board, with a button that stops it. */
function Showcase({ replay: { step, isRunning, toggle } }: { replay: ReturnType<typeof useReplay> }) {
  const { t } = useLang();
  return (
    <div className="showcase">
      <div className="wood">
        <Board
          board={FRAMES[step]}
          lastMove={MOVES[step]}
          winLine={step === LAST ? WINNING_FIVE : undefined}
          view={PART}
          coords={false}
          label={t('home.exampleGame')}
        />
      </div>
      <div className="replay">
        <button
          className="btn sm"
          onClick={toggle}
          aria-label={isRunning ? t('home.pauseGameReplay') : t('home.resumeGameReplay')}
        >
          <Icon name={isRunning ? 'pause' : 'resume'} />
          {t('home.gameReplay')}
          <span>·</span>
          {t('home.move', { move: step + 1 })}
        </button>
      </div>
    </div>
  );
}
