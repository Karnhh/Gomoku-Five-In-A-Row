// Interactive figures that run the real engine: move ordering, and iterative deepening.
import { useEffect, useRef, useState } from 'react';
import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';
import { cellLabel } from '@gomoku/shared/rules';
import { SECOND_MS } from '@gomoku/shared/time';
import { EngineClient } from '../ai-worker/client.ts';
import { DataTable } from '../components/DataTable.tsx';
import { fmtScore } from '../components/fmtScore.ts';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import { mono } from '../components/tableCells.ts';
import { SAMPLE, setupBoard } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';
import type { MessageKey } from '../i18n/index.tsx';

/** What the engine is asked in both demos. */
const QUESTION = { board: setupBoard(SAMPLE), turn: SAMPLE.turn };

/** An engine worker for one widget, made on first use and stopped when the widget goes away. */
function useEngine() {
  const engine = useRef<EngineClient | null>(null);
  useEffect(() => () => engine.current?.cancel(), []);
  return () => {
    engine.current ??= new EngineClient();
    return engine.current;
  };
}

/** How deep the experiment can look. */
const DEPTHS = [3, 4, 5];
const USUAL_DEPTH = 4;
/** One line of the move-ordering table: only pruning and order change. */
const METHODS: readonly { name: MessageKey; options: Partial<SearchOptions> }[] = [
  { name: 'learn.minimaxNoPruning', options: { alphaBeta: false } },
  { name: 'learn.alphaBetaWorstMovesFirst', options: { order: 'worst' } },
  { name: 'learn.alphaBetaBoardOrder', options: { order: 'index' } },
  { name: 'learn.alphaBetaBestMovesFirst', options: { order: 'best' } },
];
/** The same work for every method: the whole tree to one depth, however long it takes. */
const sameWork = (depth: number): Partial<SearchOptions> => ({
  timeMs: Infinity,
  minDepth: depth,
  maxDepth: depth,
  width: 8,
  rootWidth: 8,
  exactRoot: false,
});
/** A bar that is too short to see would look like no bar at all. */
const SHORTEST_BAR = 0.01;

/** Same position, same depth, same candidate set, searched in four ways. */
export function OrderingBench() {
  const { t, num } = useLang();
  const getEngine = useEngine();
  const [depth, setDepth] = useState(USUAL_DEPTH);
  /** by method, null until it has run; no list before the first run */
  const [results, setResults] = useState<(SearchResult | null)[] | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function run() {
    const engine = getEngine();
    engine.cancel();
    setIsBusy(true);
    const found: (SearchResult | null)[] = METHODS.map(() => null);
    setResults(found);
    for (const [i, { options }] of METHODS.entries()) {
      const outcome = await engine.run(QUESTION, { ...sameWork(depth), ...options });
      if (outcome.status === 'cancelled') return;
      if (outcome.status === 'failed') break;
      found[i] = outcome.result;
      setResults([...found]);
    }
    setIsBusy(false);
  }

  /** The results so far, and those that a running experiment would still bring, are answers for another depth. */
  function chooseDepth(option: number) {
    getEngine().cancel();
    setIsBusy(false);
    setResults(null);
    setDepth(option);
  }

  return (
    <div className="widget">
      <div className="widget-controls">
        <span className="field-label">{t('learn.depth')}</span>
        <SlidingChoices className="small" role="group" aria-label={t('learn.depth')}>
          {DEPTHS.map((option) => (
            <button key={option} aria-pressed={depth === option} onClick={() => chooseDepth(option)}>
              {num(option)}
            </button>
          ))}
        </SlidingChoices>
        <button className="btn primary" onClick={() => void run()} disabled={isBusy}>
          {isBusy ? t('learn.running') : t('learn.runExperiment')}
        </button>
        <span className="muted small">{t('learn.samplePositionAbove8Moves')}</span>
      </div>
      {results && <BenchTable results={results} />}
      {results?.every(Boolean) && <p className="muted small">{t('learn.everyMethodReturnsSameValue')}</p>}
    </div>
  );
}

/** What each way has cost so far. */
function BenchTable({ results }: { results: readonly (SearchResult | null)[] }) {
  const { t, num } = useLang();
  const most = Math.max(1, ...results.map((result) => result?.nodes ?? 0));
  const bar = (result: SearchResult | null) => (
    <div className="bar">
      <i style={{ transform: `scaleX(${result ? Math.max(SHORTEST_BAR, result.nodes / most) : 0})` }} />
    </div>
  );
  return (
    <DataTable
      className="bench"
      head={[t('learn.method'), t('learn.nodesSearched'), null, t('learn.value')]}
      rows={METHODS.map(({ name }, i) => {
        const result = results[i];
        return [
          t(name),
          mono(result ? num(result.nodes) : '…'),
          { look: 'bar-cell', content: bar(result) },
          mono(result && fmtScore(result.score, t)),
        ];
      })}
    />
  );
}

/** Deeper than the engine gets in a second. */
const OUT_OF_REACH = 12;

/** Runs the real engine for one second and lists what each iteration cost. */
export function DeepeningDemo() {
  const { t, num } = useLang();
  const getEngine = useEngine();
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function run() {
    const engine = getEngine();
    engine.cancel();
    setResult(null);
    setIsBusy(true);
    const outcome = await engine.run(QUESTION, { timeMs: SECOND_MS, maxDepth: OUT_OF_REACH }, setResult);
    if (outcome.status === 'cancelled') return;
    if (outcome.status === 'finished') setResult(outcome.result);
    setIsBusy(false);
  }

  return (
    <div className="widget">
      <div className="widget-controls">
        <button className="btn primary" onClick={() => void run()} disabled={isBusy}>
          {isBusy ? t('common.thinking') : t('learn.thinkFor1Second')}
        </button>
        <span className="muted small">{t('learn.sameSamplePositionBlackTo')}</span>
      </div>
      {result && (
        <DataTable
          head={[
            t('learn.depth'),
            t('learn.nodesSoFar'),
            t('learn.timeSoFarMs'),
            t('learn.bestMove'),
            t('common.score'),
          ]}
          rows={result.iterations.map(({ depth, nodes, timeMs, best, score }) =>
            [num(depth), num(nodes), num(Math.round(timeMs)), cellLabel(best), fmtScore(score, t)].map(mono),
          )}
        />
      )}
      {result && !isBusy && (
        <p className="muted small">
          {t('learn.timeRanOutDuringDepth', { next: result.depth + 1, depth: result.depth })}
        </p>
      )}
    </div>
  );
}
