// Interactive figures for move candidates and evaluation. Those that run a search are in SearchDemos.tsx.
import { useMemo, useState } from 'react';
import { EVAL_WEIGHTS, evalBreakdown } from '@gomoku/ai/game-playing';
import { BLACK, CELLS, EMPTY, findWinner, other } from '@gomoku/shared/rules';
import { lastOf } from '@gomoku/shared/lists';
import Board from '../components/Board.tsx';
import { DataTable } from '../components/DataTable.tsx';
import { fmtScore } from '../components/fmtScore.ts';
import { mono } from '../components/tableCells.ts';
import { SAMPLE, setupBoard } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';

/** The position that all demos of the page share. */
const sample = setupBoard(SAMPLE);
/** Whose stone comes after so many others have been added. */
const colorOf = (added: number) => (added % 2 === 0 ? SAMPLE.turn : other(SAMPLE.turn));

/** Shows which empty points the search will even consider. */
export function CandidateDemo() {
  const { t, num } = useLang();
  const { candidates } = useMemo(() => evalBreakdown(sample, SAMPLE.turn), []);
  const stones = sample.filter((stone) => stone !== EMPTY).length;
  return (
    <div className="widget two-col">
      <Board board={sample} dots={candidates} coords={false} label={t('learn.candidateMoves')} />
      <div>
        <div className="big-compare">
          <div>
            <span className="num">{num(CELLS - stones)}</span>
            <span className="lbl">{t('learn.emptyPoints')}</span>
          </div>
          <span className="arrow">→</span>
          <div>
            <span className="num accent">{num(candidates.length)}</span>
            <span className="lbl">{t('learn.within2StepsOfStone')}</span>
          </div>
        </div>
        <p className="muted">{t('learn.brickRedDotsAreMoves')}</p>
        <p className="muted small">{t('learn.tradeOffIfBestMove')}</p>
      </div>
    </div>
  );
}

/** Click to add stones and watch the feature counts and Eval change. */
export function EvalDemo() {
  const { t } = useLang();
  const [added, setAdded] = useState<number[]>([]);
  const board = useMemo(() => {
    const stones = [...sample];
    added.forEach((cell, i) => {
      stones[cell] = colorOf(i);
    });
    return stones;
  }, [added]);
  const won = findWinner(board);
  return (
    <div className="widget two-col">
      <div>
        <Board
          board={board}
          onPlay={won ? undefined : (cell) => setAdded([...added, cell])}
          lastMove={lastOf(added)}
          winLine={won?.line}
          coords={false}
        />
        <div className="widget-controls">
          <button className="btn" onClick={() => setAdded(added.slice(0, -1))} disabled={!added.length}>
            {t('common.undo')}
          </button>
          <button className="btn" onClick={() => setAdded([])} disabled={!added.length}>
            {t('common.reset')}
          </button>
          <span className="muted small">{t('learn.clickBoardToAddStones')}</span>
        </div>
      </div>
      <EvalTable board={board} />
    </div>
  );
}

/** Lines of five with so many stones of one color. */
const FEATURES = [1, 2, 3, 4];

/** How the evaluation adds up, from Black's point of view. */
function EvalTable({ board }: { board: number[] }) {
  const { t } = useLang();
  const { black, white } = useMemo(() => evalBreakdown(board, BLACK), [board]);
  const sum = (lines: number[]) => FEATURES.reduce((total, k) => total + lines[k] * EVAL_WEIGHTS[k], 0);
  const [blackSum, whiteSum] = [sum(black), sum(white)];
  return (
    <div>
      <DataTable
        hasTotal
        head={[t('learn.featureLinesOfFiveWith'), 'w', t('common.black'), t('common.white')]}
        rows={[
          ...FEATURES.map((k) => [`k = ${k}`, mono(EVAL_WEIGHTS[k]), mono(black[k]), mono(white[k])]),
          [t('learn.weightedSum'), null, mono(blackSum), mono(whiteSum)],
        ]}
      />
      <div className="eval-total" dir="ltr">
        Eval (<bdi>{t('learn.blacksView')}</bdi>) = {blackSum} − {whiteSum} ={' '}
        <b className="mono">{fmtScore(blackSum - whiteSum)}</b>
      </div>
      <p className="muted small">{t('learn.openFourCountsTwiceTwo')}</p>
    </div>
  );
}
