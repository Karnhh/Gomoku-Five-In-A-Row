// The pattern library (/patterns): the basic shapes and forks. Each is a small puzzle (find the
// point, or show the answer), and every answer can be shown at once to read the page as a reference.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BLACK, WHITE, cellLabel, cellsOf } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import type { Ghost, Mark } from '../components/Board.tsx';
import { PATTERNS, analyzeLink, setupBoard } from '../data/positions.ts';
import type { Pattern } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';

/** The pattern library, grouped into basic shapes and forks. */
export default function Patterns() {
  const { t } = useLang();
  const [showsAll, setShowsAll] = useState(false);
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
        <span>{showsAll ? t('patterns.marksShowOnEveryBoard') : t('patterns.marksAppearOnceYouFind')}</span>
        <button className="btn sm" aria-pressed={showsAll} onClick={() => setShowsAll(!showsAll)}>
          {showsAll ? t('patterns.playAsPuzzles') : t('patterns.showAllAnswers')}
        </button>
      </div>

      <h2 className="section-title">{t('patterns.basicShapes')}</h2>
      <PatternGrid group="basic" showsAll={showsAll} />

      <h2 className="section-title">{t('patterns.forksTwoThreatsAtOnce')}</h2>
      <p className="muted">{t('patterns.opponentGetsOneMoveAt')}</p>
      <PatternGrid group="fork" showsAll={showsAll} />

      <div className="callout note">{t('patterns.prioritiesOnYourMove1')}</div>
    </main>
  );
}

/** The patterns of one group. */
const PatternGrid = ({ group, showsAll }: { group: Pattern['group']; showsAll: boolean }) => (
  <div className="pattern-grid">
    {PATTERNS.filter((pattern) => pattern.group === group).map((pattern) => (
      <PatternCard key={pattern.id} pattern={pattern} showsAll={showsAll} />
    ))}
  </div>
);

/** Black looks for the points marked ★, White has to block at those marked ✕. */
function usePuzzle({ keys, blocks }: Pattern) {
  const { t } = useLang();
  const answers = cellsOf(keys ?? blocks ?? '');
  const points = answers.map(cellLabel).join(t('patterns.orBetweenPoints'));
  const marks = (kind: Mark['kind']) => answers.map((cell) => ({ cell, kind }));
  return keys
    ? {
        answers,
        marks: marks('key'),
        color: BLACK,
        question: t('patterns.whereShouldBlackPlay'),
        answer: t('patterns.blackShouldPlayAt', { points }),
      }
    : {
        answers,
        marks: marks('block'),
        color: WHITE,
        question: t('patterns.whereMustWhiteBlock'),
        answer: t('patterns.whiteMustBlockAt', { points }),
      };
}

/** One pattern: its board with ★ and ✕ marks, the explanation, and the link to the analysis board. */
function PatternCard({ pattern, showsAll }: { pattern: Pattern; showsAll: boolean }) {
  const { t } = useLang();
  const [guess, setGuess] = useState<number | null>(null);
  const [showsAnswer, setShowsAnswer] = useState(false);
  const { answers, marks, color, question, answer } = usePuzzle(pattern);
  const isPuzzle = answers.length > 0;
  const isSolved = guess !== null && answers.includes(guess);
  const isRevealed = showsAll || showsAnswer || isSolved;
  // a wrong try stays on the board as a faint stone, so it is clear which point was tried
  const tried: Ghost[] | undefined = guess !== null && !isRevealed ? [{ cell: guess, color }] : undefined;
  const board = setupBoard(pattern.setup);
  const hint = guess === null ? question : t('patterns.tryAnotherPoint');

  return (
    <article className="card pattern" id={pattern.id}>
      <div className="pattern-board">
        <Board
          board={board}
          view={pattern.view}
          marks={isRevealed ? marks : []}
          onPlay={isPuzzle && !isRevealed ? setGuess : undefined}
          ghosts={tried}
          coords={false}
          label={t(pattern.name)}
        />
      </div>
      <div className="pattern-body">
        <h3>{t(pattern.name)}</h3>
        {isPuzzle && showsAll && <p>{answer}</p>}
        {isPuzzle && !showsAll && (
          <>
            <p role="status">
              {isSolved && t('patterns.correct')}
              {isRevealed ? answer : hint}
            </p>
            <button
              className="btn"
              onClick={() => {
                setGuess(null);
                setShowsAnswer(!isRevealed);
              }}
            >
              {isRevealed ? t('patterns.retry') : t('patterns.showAnswer')}
            </button>
          </>
        )}
        {(!isPuzzle || isRevealed) && <p className="muted">{t(pattern.desc)}</p>}
        <Link className="btn" to={analyzeLink(board, pattern.setup.turn)}>
          {t('patterns.tryOnAnalysisBoard')}
        </Link>
      </div>
    </article>
  );
}
