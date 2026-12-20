// Home page with a replay of a short game and links to the main sections.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { boardFromMoves } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import { Icon } from '../components/Studio.tsx';
import { Lines } from '../components/Lines.tsx';
import { cells } from '../data/positions.ts';
import { useLang } from '../i18n.tsx';

// A short replay, ending with Black's diagonal five.
const moves = cells('H8 H9 G9 I7 I9 J9 J10 K11 G8 F8 H7 H6 I8 J8 H10 G10 F6 F9 G6 E6 G7');
const winningFive = cells('F6 G7 H8 I9 J10');
const frames = moves.map((_, i) => boardFromMoves(moves.slice(0, i + 1)));

// Keep the same line arrays across replay frames so only language changes require a new measurement.
const tagline = {
  th: {
    wide: ['ผลัดกันวางหมากบนกระดาน 15 × 15', 'ใครเรียงได้ 5 ตัวก่อนชนะ'],
    narrow: ['ผลัดกันวางหมาก', 'บนกระดาน 15 × 15', 'ใครเรียงได้ 5 ตัวก่อนชนะ'],
  },
  en: {
    wide: ['Take turns placing stones on a 15 × 15 board.', 'Line up five in any direction to win.'],
    narrow: ['Take turns placing stones', 'on a 15 × 15 board.', 'Line up five in any', 'direction to win.'],
  },
};

/** Pauses the replay and scenery together when the user requests reduced motion. */
export default function Home() {
  const { lang, t } = useLang();
  const [step, setStep] = useState(14);
  const [running, setRunning] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pause = () => {
      if (preference.matches) setRunning(false);
    };
    preference.addEventListener('change', pause);
    return () => preference.removeEventListener('change', pause);
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(
      () => setStep((i) => (i === moves.length - 1 ? 9 : i + 1)),
      step === moves.length - 1 ? 3600 : 1550,
    );
    return () => clearTimeout(timer);
  }, [running, step]);
  return (
    <main className={running ? 'landing' : 'landing paused'}>
      <div className="spring" aria-hidden="true">
        <div className="twig" />
        {Array.from({ length: 8 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="scenery" aria-hidden="true" />
      <div className="night" aria-hidden="true">
        <div className="glow far" />
        <div className="glow near" />
        <div className="lantern near" />
        <div className="lantern far" />
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="start-grid">
        <div className="welcome">
          <div className="eyebrow">{t('หมากห้าตัว', 'Five in a row')}</div>
          <h1>
            Gomoku<span>.</span>
          </h1>
          <Lines className="tagline" {...tagline[lang]} min={15} />
          <div className="launch">
            <Link className="btn primary big" to="/play">
              <Icon name="play" />
              {t('เริ่มเล่น', 'Play now')}
              <Icon name="arrow" />
            </Link>
            <Link className="btn big" to="/analyze">
              <Icon name="analyze" />
              {t('วิเคราะห์', 'Analyze')}
            </Link>
            <Link className="btn big" to="/theory">
              <Icon name="learn" />
              {t('เรียนรู้', 'Learn')}
            </Link>
          </div>
        </div>
        <div className="showcase">
          <div className="wood">
            <Board
              board={frames[step]}
              lastMove={moves[step]}
              winLine={step === moves.length - 1 ? winningFive : undefined}
              view={[2, 2, 12, 12]}
              coords={false}
              label={t('ตัวอย่างการเดินหมาก', 'Example game')}
            />
          </div>
          <div className="replay">
            <button
              className="btn sm"
              onClick={() => setRunning(!running)}
              aria-label={
                running ? t('หยุดเกมตัวอย่างชั่วคราว', 'Pause game replay') : t('เล่นเกมตัวอย่างต่อ', 'Resume game replay')
              }
            >
              <Icon name={running ? 'pause' : 'resume'} />
              {t('เกมตัวอย่าง', 'Game replay')}
              <span>·</span>
              {t('ตาที่', 'Move')} {step + 1}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
