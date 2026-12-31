// The engine's suggestions for the position on the analysis board.
import { WIN, WIN_THRESHOLD } from '@gomoku/ai/game-playing';
import type { SearchResult } from '@gomoku/ai/game-playing';
import { cellLabel } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { SECOND_MS } from '@gomoku/shared/time';
import { AdviceFailed } from '../components/AdviceFailed.tsx';
import { Check } from '../components/Check.tsx';
import { fmtScore } from '../components/fmtScore.ts';
import { ResultSkeleton } from '../components/Skeleton.tsx';
import { StoneChip } from '../components/StoneChip.tsx';
import { ThinkingRow } from '../components/ThinkingRow.tsx';
import { ThinkTimes } from '../components/ThinkTimes.tsx';
import type { Advice } from '../components/useAdvice.ts';
import { useColorName } from '../components/useColorName.ts';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import type { LatestResult } from './useLatestResult.ts';

interface OtherSideProps {
  turn: Player;
  /** the engine's advice for that side */
  advice: Advice;
  onPlay: (cell: number) => void;
  onAdvise: (side: Player | 0) => void;
}

/** It is the turn of the side that gets no advice. */
export function OtherSide({ turn, advice: { result, failed, retry }, onPlay, onAdvise }: OtherSideProps) {
  const { t } = useLang();
  const color = useColorName()(turn);
  return (
    <section className="card panel">
      <b>{t('analyze.itIsSTurnNot', { color })}</b>
      <p className="muted">{t('analyze.placeSActualMoveOn', { color })}</p>
      {failed && <AdviceFailed retry={retry} />}
      <div className="tree-actions">
        {(result || !failed) && (
          <button className="btn" onClick={() => result && onPlay(result.best)} disabled={!result}>
            {result ? t('analyze.playSSuggestedMove', { color, point: cellLabel(result.best) }) : t('common.thinking')}
          </button>
        )}
        <button className="btn" onClick={() => onAdvise(turn)}>
          {t('analyze.switchTo', { color })}
        </button>
        <button className="btn" onClick={() => onAdvise(0)}>
          {t('analyze.adviseBothSides')}
        </button>
      </div>
    </section>
  );
}

interface AdvisorProps {
  turn: Player;
  advice: Advice;
  /** the answer to show: that for this position, or the one before while the engine works */
  latest: LatestResult;
  timeMs: number;
  onTime: (ms: number) => void;
  /** colors on the board for how good each move is */
  showsHeat: boolean;
  onShowHeat: (on: boolean) => void;
  onPlay: (cell: number) => void;
}

/** The best move, the lines the engine expects, and how it can be set. */
export function Advisor(props: AdvisorProps) {
  const { t } = useLang();
  const { turn, advice, latest, timeMs, onTime, showsHeat, onShowHeat, onPlay } = props;
  const { result, thinking, stop } = advice;
  const { isStale } = latest;
  const shown = latest.result?.moves.length ? latest.result : null;
  return (
    <section className="card panel advisor">
      {advice.failed && <AdviceFailed retry={advice.retry} />}
      {thinking && !latest.result && <ResultSkeleton />}
      {shown && <BestMove {...{ turn, isStale, onPlay }} result={shown} />}
      {(thinking || result) && <ThinkingRow advice={advice} timeMs={timeMs} hidesProgress onStop={stop} />}
      <details className="options">
        <summary>
          {t('analyze.suggestionSettings')}
          <span>{t('common.sec', { seconds: timeMs / SECOND_MS })}</span>
        </summary>
        <div className="panel-head">
          <ThinkTimes timeMs={timeMs} onTime={onTime} />
          <Check checked={showsHeat} onChange={onShowHeat}>
            {t('common.showMoveRankings')}
          </Check>
        </div>
      </details>
      {shown && (
        <>
          <PredictedLines result={shown} isStale={isStale} onPlay={onPlay} />
          <SearchStatistics result={shown} />
        </>
      )}
      <p className="muted small estimate">{t('analyze.aiEvaluatesLimitedSetOf')}</p>
    </section>
  );
}

interface ResultProps {
  result: SearchResult;
  /** the answer for the position before this one, while the new one is worked out */
  isStale: boolean;
  onPlay: (cell: number) => void;
}

/** The suggested move with its score, and a button that plays it. */
function BestMove({ turn, result: { best, score }, isStale, onPlay }: ResultProps & { turn: Player }) {
  const { t } = useLang();
  const color = useColorName()(turn);
  /**
   * Ordinary scores swing with the parity of the search depth, so no verdict
   * such as "Black is better" is drawn from them: only forced results are named.
   */
  const verdict = () => {
    if (score >= WIN_THRESHOLD) return t('analyze.canForceWinInPly', { color, plies: WIN - score });
    if (score <= -WIN_THRESHOLD) return t('analyze.cannotHoldWithinPlyPlies', { color, plies: WIN + score });
    return null;
  };
  const named = verdict();
  return (
    <div className={cx('result-block', isStale && 'stale')} aria-busy={isStale}>
      <div className="best-row">
        <div className="pick">
          <span className="pick-title">
            <StoneChip player={turn} small />
            {t('analyze.suggestedFor', { color })}
          </span>
          <strong className="best-move mono">{cellLabel(best)}</strong>
          <span className="evaluation">
            {t('common.score')} <b className="mono">{fmtScore(score, t)}</b>
          </span>
        </div>
        <div className="fuji" aria-hidden="true" />
      </div>
      {named && <div className="best-desc">{named}</div>}
      <button className="btn primary start" onClick={() => onPlay(best)} disabled={isStale}>
        {t('analyze.play', { point: cellLabel(best) })}
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

/** So many moves are listed, each with so many of the moves expected after it. */
const LINES = 8;
const REPLIES = 4;

/** The best moves, each with the line of play expected after it. */
function PredictedLines({ result, isStale, onPlay }: ResultProps) {
  const { t } = useLang();
  return (
    <details>
      <summary>{t('analyze.predictedLines')}</summary>
      <p className="muted small">{t('analyze.selectRowToPlayIts')}</p>
      <ol className="move-list">
        {result.moves.slice(0, LINES).map(({ cell, pv, score }, i) => (
          <li key={cell}>
            <button disabled={isStale} onClick={() => onPlay(cell)} title={t('analyze.playThisMove')}>
              <span className="rank">{i + 1}</span>
              <b className="mono">{cellLabel(cell)}</b>
              <span className="pv muted small mono">
                {pv
                  .slice(1, 1 + REPLIES)
                  .map(cellLabel)
                  .join(' ')}
              </span>
              <span className="mono sc">{fmtScore(score, t)}</span>
            </button>
          </li>
        ))}
      </ol>
    </details>
  );
}

/** How deep the engine looked, and at how many positions. */
function SearchStatistics({ result: { depth, nodes, cutoffs, timeMs } }: { result: SearchResult }) {
  const { t, rich, num } = useLang();
  return (
    <details>
      <summary>{t('analyze.searchStatistics')}</summary>
      <div className="meta-row muted small">
        <span>
          {t('common.depth')} <b className="mono">{num(depth)}</b>
        </span>
        <span>
          {t('analyze.positionsSearched')} <b className="mono">{num(nodes)}</b>
        </span>
        <span>
          {t('analyze.alphaBetaCutoffs')} <b className="mono">{num(cutoffs)}</b>
        </span>
        <span>{rich('analyze.milliseconds', { time: <b className="mono">{num(Math.round(timeMs))}</b> })}</span>
      </div>
    </details>
  );
}
