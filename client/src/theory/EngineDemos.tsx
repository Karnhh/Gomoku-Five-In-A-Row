// Interactive figures for move candidates, evaluation, ordering and iterative deepening.
import { useEffect, useMemo, useRef, useState } from 'react';
import { EVAL_WEIGHTS, evalBreakdown } from '@gomoku/ai/game-playing';
import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';
import { CELLS, cellLabel, findWinner, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { EngineClient } from '../ai-worker/client.ts';
import Board from '../components/Board.tsx';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import { fmtScore } from '../components/SubTreeView.tsx';
import { SAMPLE, setupBoard } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';

const sample = setupBoard(SAMPLE);
const SAMPLE_QUESTION = { board: sample, turn: SAMPLE.turn };

/** An engine worker for one widget, made on first use and stopped when the widget goes away. */
function useEngine() {
  const ref = useRef<EngineClient | null>(null);
  useEffect(() => () => ref.current?.cancel(), []);
  return () => (ref.current ??= new EngineClient());
}

/** Shows which empty points the search will even consider. */
export function CandidateDemo() {
  const { t, num } = useLang();
  const { candidates } = useMemo(() => evalBreakdown(sample, SAMPLE.turn), []);
  const stones = sample.filter(Boolean).length;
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
  const [extra, setExtra] = useState<{ cell: number; color: Player }[]>([]);
  const board = useMemo(() => {
    const b = [...sample];
    for (const s of extra) b[s.cell] = s.color;
    return b;
  }, [extra]);
  const turn: Player = extra.length % 2 === 0 ? SAMPLE.turn : other(SAMPLE.turn);
  const done = !!findWinner(board);
  const e = useMemo(() => evalBreakdown(board, 1), [board]);
  const sum = (f: number[]) => [1, 2, 3, 4].reduce((s, k) => s + f[k] * EVAL_WEIGHTS[k], 0);
  const total = sum(e.black) - sum(e.white);
  return (
    <div className="widget two-col">
      <div>
        <Board
          board={board}
          onPlay={done ? undefined : (cell) => setExtra([...extra, { cell, color: turn }])}
          lastMove={extra[extra.length - 1]?.cell ?? null}
          winLine={findWinner(board)?.line}
          coords={false}
        />
        <div className="widget-controls">
          <button className="btn" onClick={() => setExtra(extra.slice(0, -1))} disabled={!extra.length}>
            {t('common.undo')}
          </button>
          <button className="btn" onClick={() => setExtra([])} disabled={!extra.length}>
            {t('common.reset')}
          </button>
          <span className="muted small">{t('learn.clickBoardToAddStones')}</span>
        </div>
      </div>
      <div>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('learn.featureLinesOfFiveWith')}</th>
              <th>w</th>
              <th>{t('common.black')}</th>
              <th>{t('common.white')}</th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4].map((k) => (
              <tr key={k}>
                <td>k = {k}</td>
                <td className="mono">{EVAL_WEIGHTS[k]}</td>
                <td className="mono">{e.black[k]}</td>
                <td className="mono">{e.white[k]}</td>
              </tr>
            ))}
            <tr className="total">
              <td>{t('learn.weightedSum')}</td>
              <td />
              <td className="mono">{sum(e.black)}</td>
              <td className="mono">{sum(e.white)}</td>
            </tr>
          </tbody>
        </table>
        <div className="eval-total" dir="ltr">
          Eval (<bdi>{t('learn.blacksView')}</bdi>) = {sum(e.black)} − {sum(e.white)} ={' '}
          <b className="mono">{fmtScore(total)}</b>
        </div>
        <p className="muted small">{t('learn.openFourCountsTwiceTwo')}</p>
      </div>
    </div>
  );
}

/** One line of the move-ordering table: a search setting and its result (null until it has run). */
interface BenchRow {
  key: string;
  res: SearchResult | null;
}

/** Same position, same depth, same candidate set: only pruning and order change. */
export function OrderingBench() {
  const { t, num } = useLang();
  const getEngine = useEngine();
  const [depth, setDepth] = useState(4);
  const [rows, setRows] = useState<BenchRow[] | null>(null);
  const [busy, setBusy] = useState(false);

  const variants: [string, string, Partial<SearchOptions>][] = [
    ['mm', t('learn.minimaxNoPruning'), { alphaBeta: false }],
    ['worst', t('learn.alphaBetaWorstMovesFirst'), { order: 'worst' }],
    ['index', t('learn.alphaBetaBoardOrder'), { order: 'index' }],
    ['best', t('learn.alphaBetaBestMovesFirst'), { order: 'best' }],
  ];
  async function run() {
    const eng = getEngine();
    eng.cancel();
    setBusy(true);
    const base: Partial<SearchOptions> = {
      timeMs: Infinity,
      minDepth: depth,
      maxDepth: depth,
      width: 8,
      rootWidth: 8,
      exactRoot: false,
    };
    const out: BenchRow[] = variants.map(([key]) => ({ key, res: null }));
    setRows([...out]);
    for (let i = 0; i < variants.length; i++) {
      const outcome = await eng.run(SAMPLE_QUESTION, { ...base, ...variants[i][2] });
      if (outcome.status === 'cancelled') return;
      if (outcome.status === 'failed') break;
      out[i] = { ...out[i], res: outcome.result };
      setRows([...out]);
    }
    setBusy(false);
  }

  const max = Math.max(1, ...(rows ?? []).map((r) => r.res?.nodes ?? 0));
  return (
    <div className="widget">
      <div className="widget-controls">
        <span className="field-label">{t('learn.depth')}</span>
        <SlidingChoices className="small" role="group" aria-label={t('learn.depth')}>
          {[3, 4, 5].map((d) => (
            <button
              key={d}
              aria-pressed={depth === d}
              onClick={() => {
                setDepth(d);
                setRows(null);
              }}
            >
              {num(d)}
            </button>
          ))}
        </SlidingChoices>
        <button className="btn primary" onClick={run} disabled={busy}>
          {busy ? t('learn.running') : t('learn.runExperiment')}
        </button>
        <span className="muted small">{t('learn.samplePositionAbove8Moves')}</span>
      </div>
      {rows && (
        <table className="data-table bench">
          <thead>
            <tr>
              <th>{t('learn.method')}</th>
              <th>{t('learn.nodesSearched')}</th>
              <th />
              <th>{t('learn.value')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>{variants.find(([key]) => key === r.key)?.[1]}</td>
                <td className="mono">{r.res ? num(r.res.nodes) : '…'}</td>
                <td className="bar-cell">
                  <div className="bar">
                    <i style={{ transform: `scaleX(${r.res ? Math.max(0.01, r.res.nodes / max) : 0})` }} />
                  </div>
                </td>
                <td className="mono">{r.res ? fmtScore(r.res.score, t) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows?.every((r) => r.res) && <p className="muted small">{t('learn.everyMethodReturnsSameValue')}</p>}
    </div>
  );
}

/** Runs the real engine for one second and lists what each iteration cost. */
export function DeepeningDemo() {
  const { t, num } = useLang();
  const getEngine = useEngine();
  const [res, setRes] = useState<SearchResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    const eng = getEngine();
    eng.cancel();
    setRes(null);
    setBusy(true);
    const outcome = await eng.run(SAMPLE_QUESTION, { timeMs: 1000, maxDepth: 12 }, setRes);
    if (outcome.status === 'cancelled') return;
    if (outcome.status === 'finished') setRes(outcome.result);
    setBusy(false);
  }

  return (
    <div className="widget">
      <div className="widget-controls">
        <button className="btn primary" onClick={run} disabled={busy}>
          {busy ? t('common.thinking') : t('learn.thinkFor1Second')}
        </button>
        <span className="muted small">{t('learn.sameSamplePositionBlackTo')}</span>
      </div>
      {res && (
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('learn.depth')}</th>
              <th>{t('learn.nodesSoFar')}</th>
              <th>{t('learn.timeSoFarMs')}</th>
              <th>{t('learn.bestMove')}</th>
              <th>{t('common.score')}</th>
            </tr>
          </thead>
          <tbody>
            {res.iterations.map((it) => (
              <tr key={it.depth}>
                <td className="mono">{num(it.depth)}</td>
                <td className="mono">{num(it.nodes)}</td>
                <td className="mono">{num(Math.round(it.timeMs))}</td>
                <td className="mono">{cellLabel(it.best)}</td>
                <td className="mono">{fmtScore(it.score, t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {res && !busy && (
        <p className="muted small">{t('learn.timeRanOutDuringDepth', { next: res.depth + 1, depth: res.depth })}</p>
      )}
    </div>
  );
}
