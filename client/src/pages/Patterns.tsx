// The pattern library (/patterns): the basic shapes and forks. Each is a small puzzle (find the
// point, or show the answer), and every answer can be shown at once to read the page as a reference.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cellLabel } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import type { Ghost, Mark } from '../components/Board.tsx';
import { PATTERNS, analyzeLink, cells, setupBoard } from '../data/positions.ts';
import type { Pattern } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';

/** One pattern: its board with ★ and ✕ marks, the explanation, and the link to the analysis board. */
function PatternCard({ p, showAll }: { p: Pattern; showAll: boolean }) {
  const { t } = useLang();
  const [guess, setGuess] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const answers = cells(p.keys ?? p.blocks ?? '');
  const solved = guess !== null && answers.includes(guess);
  const reveal = showAll || showAnswer || solved;
  const points = answers.map(cellLabel).join(t('patterns.orBetweenPoints'));
  const answer = p.keys ? t('patterns.blackShouldPlayAt', { points }) : t('patterns.whiteMustBlockAt', { points });
  const question = p.keys ? t('patterns.whereShouldBlackPlay') : t('patterns.whereMustWhiteBlock');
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
          label={t(p.name)}
        />
      </div>
      <div className="pattern-body">
        <h3>{t(p.name)}</h3>
        {answers.length > 0 &&
          (showAll ? (
            <p>{answer}</p>
          ) : (
            <>
              <p role="status">
                {solved && t('patterns.correct')}
                {reveal ? answer : guess === null ? question : t('patterns.tryAnotherPoint')}
              </p>
              <button
                className="btn"
                onClick={() => {
                  setGuess(null);
                  setShowAnswer(!reveal);
                }}
              >
                {reveal ? t('patterns.retry') : t('patterns.showAnswer')}
              </button>
            </>
          ))}
        {(!answers.length || reveal) && <p className="muted">{t(p.desc)}</p>}
        <Link className="btn" to={analyzeLink(board, p.setup.turn)}>
          {t('patterns.tryOnAnalysisBoard')}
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
      <span className="tag">{t('common.patterns')}</span>
      <h1>{t('patterns.patternLibrary')}</h1>
      <p className="muted intro">{t('patterns.findWhereBlackShouldPlay')}</p>
      <div className="legend-row muted small">
        <span>
          <i className="lg key">★</i> {t('patterns.whereBlackShouldPlay')}
        </span>
        <span>
          <i className="lg block">✕</i> {t('patterns.whereWhiteMustBlock')}
        </span>
        <span>{showAll ? t('patterns.marksShowOnEveryBoard') : t('patterns.marksAppearOnceYouFind')}</span>
        <button className="btn sm" aria-pressed={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? t('patterns.playAsPuzzles') : t('patterns.showAllAnswers')}
        </button>
      </div>

      <h2 className="section-title">{t('patterns.basicShapes')}</h2>
      <div className="pattern-grid">
        {PATTERNS.filter((p) => p.group === 'basic').map((p) => (
          <PatternCard key={p.id} p={p} showAll={showAll} />
        ))}
      </div>

      <h2 className="section-title">{t('patterns.forksTwoThreatsAtOnce')}</h2>
      <p className="muted">{t('patterns.opponentGetsOneMoveAt')}</p>
      <div className="pattern-grid">
        {PATTERNS.filter((p) => p.group === 'fork').map((p) => (
          <PatternCard key={p.id} p={p} showAll={showAll} />
        ))}
      </div>

      <div className="callout note">{t('patterns.prioritiesOnYourMove1')}</div>
    </main>
  );
}
