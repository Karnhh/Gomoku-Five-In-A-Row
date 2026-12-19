// The pattern library (/patterns): the basic shapes and forks. Each is a small puzzle (find the
// point, or show the answer), and every answer can be shown at once to read the page as a reference.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cellLabel } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import type { Ghost, Mark } from '../components/Board.tsx';
import { PATTERNS, analyzeLink, cells, setupBoard } from '../data/positions.ts';
import type { Pattern } from '../data/positions.ts';
import { useLang } from '../i18n.tsx';

/** One pattern: its board with ★ and ✕ marks, the explanation, and the link to the analysis board. */
function PatternCard({ p, showAll }: { p: Pattern; showAll: boolean }) {
  const { t, m } = useLang();
  const [guess, setGuess] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const answers = cells(p.keys ?? p.blocks ?? '');
  const solved = guess !== null && answers.includes(guess);
  const reveal = showAll || showAnswer || solved;
  const points = answers.map(cellLabel).join(t(' หรือ ', ' or '));
  const answer = p.keys
    ? t(`ดำควรเดินที่ ${points}`, `Black should play at ${points}.`)
    : t(`ขาวต้องกันที่ ${points}`, `White must block at ${points}.`);
  const question = p.keys
    ? t('ดำควรเดินตรงไหน?', 'Where should Black play?')
    : t('ขาวต้องกันตรงไหน?', 'Where must White block?');
  // a wrong try stays on the board as a faint stone, so it is clear which point was tried
  const tried: Ghost[] | undefined = guess !== null && !reveal ? [{ cell: guess, color: p.keys ? 1 : 2 }] : undefined;
  const board = setupBoard(p.setup);
  const marks: Mark[] = answers.map((cell) => ({ cell, kind: p.keys ? 'key' : 'block' }));
  return (
    <article className="card pattern" id={p.id}>
      <div className="pattern-board">
        <Board
          board={board}
          view={p.view}
          marks={reveal ? marks : []}
          onPlay={answers.length && !reveal ? setGuess : undefined}
          ghosts={tried}
          coords={false}
          label={m(p.name)}
        />
      </div>
      <div className="pattern-body">
        <h3>{m(p.name)}</h3>
        {answers.length > 0 &&
          (showAll ? (
            <p>{answer}</p>
          ) : (
            <>
              <p role="status">
                {solved && t('ถูกต้อง! ', 'Correct! ')}
                {reveal ? answer : guess === null ? question : t('ลองจุดอื่นอีกครั้ง', 'Try another point.')}
              </p>
              <button
                className="btn"
                onClick={() => {
                  setGuess(null);
                  setShowAnswer(!reveal);
                }}
              >
                {reveal ? t('ลองใหม่', 'Retry') : t('ดูเฉลย', 'Show answer')}
              </button>
            </>
          ))}
        {(!answers.length || reveal) && <p className="muted">{m(p.desc)}</p>}
        <Link className="btn" to={analyzeLink(board, p.setup.turn)}>
          {t('ลองบนกระดานวิเคราะห์ →', 'Try on the analysis board →')}
        </Link>
      </div>
    </article>
  );
}

/** The pattern library, grouped into basic shapes and forks. */
export default function Patterns() {
  const { t } = useLang();
  const [showAll, setShowAll] = useState(false);
  return (
    <main className="page">
      <span className="tag">{t('รูปแบบหมาก', 'Patterns')}</span>
      <h1>{t('คลังรูปแบบหมาก', 'Pattern library')}</h1>
      <p className="muted intro">
        {t(
          'ลองหาจุดที่ดำควรเดินหรือขาวต้องกัน ภาพแสดงเฉพาะหมากที่เกี่ยวข้องกับโจทย์ จึงอาจมีจำนวนหมากต่างจากเกมจริง',
          'Find where Black should play or White must block. These diagrams focus on the puzzle, so stone counts may differ from a full game.',
        )}
      </p>
      <div className="legend-row muted small">
        <span>
          <i className="lg key">★</i> {t('จุดที่ฝ่ายดำควรเดิน', 'where Black should play')}
        </span>
        <span>
          <i className="lg block">✕</i> {t('จุดที่ฝ่ายขาวต้องกัน', 'where White must block')}
        </span>
        <span>
          {showAll
            ? t('เครื่องหมายแสดงอยู่ทุกกระดาน', 'The marks show on every board.')
            : t('เครื่องหมายขึ้นเมื่อตอบถูกหรือกดดูเฉลย', 'The marks appear once you find the point or show the answer.')}
        </span>
        <button className="btn sm" aria-pressed={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? t('เล่นเป็นโจทย์', 'Play as puzzles') : t('แสดงเฉลยทั้งหมด', 'Show all answers')}
        </button>
      </div>

      <h2 className="section-title">{t('รูปแบบพื้นฐาน', 'Basic shapes')}</h2>
      <div className="pattern-grid">
        {PATTERNS.filter((p) => p.group === 'basic').map((p) => (
          <PatternCard key={p.id} p={p} showAll={showAll} />
        ))}
      </div>

      <h2 className="section-title">{t('Fork: บีบให้กันสองทางพร้อมกัน', 'Forks: two threats at once')}</h2>
      <p className="muted">
        {t(
          'อีกฝ่ายเดินได้ทีละตา ถ้าตาเดียวของเราสร้างภัยคุกคามสองแนว เขาจะกันได้แค่แนวเดียว นี่คือวิธีชนะหลักของเกมนี้',
          'The opponent gets one move at a time. If one move of ours creates two threats, only one can be stopped. This is the main way games are won.',
        )}
      </p>
      <div className="pattern-grid">
        {PATTERNS.filter((p) => p.group === 'fork').map((p) => (
          <PatternCard key={p.id} p={p} showAll={showAll} />
        ))}
      </div>

      <div className="callout note">
        {t(
          'ลำดับความเร่งด่วนเมื่อถึงตาเรา: (1) ถ้าเรียงห้าได้ให้เรียงเลย (2) ถ้าอีกฝ่ายมีสี่ ต้องกัน (3) ถ้าเรามีสามเปิด ให้ต่อเป็นสี่เปิด (4) ถ้าอีกฝ่ายมีสามเปิด ต้องกัน (5) มองหา fork',
          'Priorities on your move: (1) make five if you can; (2) block an enemy four; (3) turn your open three into an open four; (4) block an enemy open three; (5) look for a fork.',
        )}
      </div>
    </main>
  );
}
