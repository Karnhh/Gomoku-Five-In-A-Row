// Next-move advice shared by every game page (two players or 3–8, on one device
// or online): a hook that runs the engine in its worker, and the panel that controls it.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { cellLabel } from '@gomoku/shared/rules';
import type { Board } from '@gomoku/shared/rules';
import type { HeatCell } from './Board.tsx';
import { fmtScore } from './SubTreeView.tsx';
import { EngineClient, MAX_DEPTH, THINK_TIMES } from '../ai-worker/client.ts';
import type { SearchResult } from '@gomoku/ai/game-playing';
import { useLang } from '../i18n.tsx';

/** What useAdvice() returns. */
export interface Advice {
  /** the deepest finished result for the current position, or null */
  result: SearchResult | null;
  /** a search is running */
  thinking: boolean;
  /** the latest search ran its full time (false while thinking, and after Stop) */
  complete: boolean;
  /** goes up with every new search, so a page can tell results of different positions apart */
  runId: number;
  /** the top suggestions, ready for the board's heat layer */
  heat: HeatCell[] | undefined;
  /** end the current search early and keep its latest answer */
  stop: () => void;
}

const NOBODY: readonly number[] = [];

/**
 * Searches `board` for `turn` whenever `active` is true; cancels as soon as anything changes.
 * `players` above 2 uses the 3–8 player search, with `turn` from 1 to `players`; `out` lists
 * players who left an online game.
 */
export function useAdvice(
  board: Board,
  turn: number,
  active: boolean,
  timeMs: number,
  players = 2,
  out: readonly number[] = NOBODY,
): Advice {
  const engine = useRef<EngineClient | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [thinking, setThinking] = useState(false);
  const [complete, setComplete] = useState(false);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    engine.current ??= new EngineClient();
    const eng = engine.current;
    eng.cancel();
    setResult(null);
    setComplete(false);
    if (!active) {
      setThinking(false);
      return;
    }
    setThinking(true);
    setRunId((n) => n + 1);
    let alive = true;
    eng
      .run(
        board,
        turn,
        { timeMs, maxDepth: MAX_DEPTH },
        (r) => {
          if (alive) setResult(r);
        },
        players,
        out,
      )
      .then((r) => {
        if (alive) {
          if (r.depth > 0) setResult(r);
          setThinking(false);
          setComplete(true);
        }
      });
    return () => {
      alive = false;
    };
    // keyed on the list's contents: a poll brings a new array with the same players every second
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, turn, active, timeMs, players, out.join(',')]);
  useEffect(() => () => engine.current?.cancel(), []);

  const heat = useMemo(() => {
    if (!result || !active || result.moves.length === 0) return undefined;
    const scores = result.moves.map((m) => m.score);
    const hi = Math.max(...scores);
    const lo = Math.min(...scores);
    return result.moves.map((m, i) => ({ cell: m.cell, rank: i + 1, t: hi === lo ? 1 : (m.score - lo) / (hi - lo) }));
  }, [result, active]);

  const stop = useCallback(() => {
    engine.current?.cancel();
    setThinking(false);
  }, []);

  return { result, thinking, complete, runId, heat, stop };
}

interface Props {
  /** the "show next-move advice" switch */
  on: boolean;
  onToggle: (on: boolean) => void;
  /** thinking time chosen, in ms */
  timeMs: number;
  onTime: (ms: number) => void;
  advice: Advice;
  /** the engine is (or should be) working on the current position */
  active: boolean;
  /** called when the player presses Stop (the panel stops the search itself) */
  onStop?: () => void;
  /** shown instead of a result while advice is on but not active, e.g. "waiting for your turn" */
  idleText?: string;
  /** small print under the result, explaining what the numbers mean */
  note: string;
}

/** The advice panel: the switch, the thinking time, and the suggested move with its score and depth. */
export function HintBox({ on, onToggle, timeMs, onTime, advice, active, onStop, idleText, note }: Props) {
  const { t } = useLang();
  const { result, thinking, runId } = advice;
  // On a phone the box folds to one row (the switch, the suggested move, and a button that opens
  // the rest), with the progress as a thin line, so the board, the advice and the buttons under
  // it fit on one screen. Wider screens always show everything and never see the fold button.
  const [open, setOpen] = useState(false);
  const best = active && result && result.moves.length > 0 ? result : null;
  const peek = !active
    ? (idleText ?? '')
    : best
      ? `${cellLabel(best.best)} · ${fmtScore(best.score)}`
      : t('กำลังคิด…', 'Thinking…');
  return (
    <div className={`card hint-box ${open ? 'open' : ''}`}>
      <div className="hint-head">
        <label className="check">
          <input type="checkbox" checked={on} onChange={(e) => onToggle(e.target.checked)} />
          <span className="label-long">{t('แสดงคำแนะนำตาต่อไป', 'Show next-move advice')}</span>
          {/* the folded row on a phone has room for a word, not a sentence */}
          <span className="label-short" aria-hidden="true">
            {t('คำแนะนำ', 'Advice')}
          </span>
        </label>
        {on && (
          <>
            {/* the same news as the status line below, which screen readers already hear */}
            <span className={`hint-peek ${best ? 'mono' : 'muted'}`} aria-hidden="true">
              {peek}
            </span>
            <button
              className="hint-more"
              aria-expanded={open}
              aria-label={t('รายละเอียดคำแนะนำ', 'Advice details')}
              onClick={() => setOpen(!open)}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </>
        )}
      </div>
      {on && (
        <>
          <details className="think-settings">
            <summary>
              {t('เวลาคิด', 'Thinking time')} · {timeMs / 1000}s
            </summary>
            <div className="field">
              <span className="field-label">{t('เวลาคิด', 'Time limit')}</span>
              <div className="seg small fill" role="group" aria-label={t('เวลาคิด', 'Time limit')}>
                {THINK_TIMES.map((ms) => (
                  <button
                    key={ms}
                    aria-pressed={timeMs === ms}
                    className={timeMs === ms ? 'on' : ''}
                    onClick={() => onTime(ms)}
                  >
                    {ms / 1000}s
                  </button>
                ))}
              </div>
            </div>
          </details>
          {/* One shape in every state, so the panel never changes height and the buttons under it
              never jump: a status row (thinking, how long it took, or what it is waiting for), then
              two lines (the move, then its score and depth), whatever the numbers. */}
          {(active || idleText) && (
            <>
              <div className={`thinking ${active && thinking ? '' : 'done'}`}>
                <div className="progress" role="progressbar" aria-label={t('กำลังคิด', 'Thinking')}>
                  <i
                    key={runId}
                    style={{ animationDuration: `${timeMs}ms`, '--run': `${timeMs}ms` } as CSSProperties}
                  />
                </div>
                <span className="muted small">
                  {!active
                    ? idleText
                    : !thinking && result
                      ? t(
                          `คิดเสร็จใน ${(result.timeMs / 1000).toFixed(1)} วินาที`,
                          `Done in ${(result.timeMs / 1000).toFixed(1)} s`,
                        )
                      : result
                        ? t(`กำลังคิด… ค้นเสร็จแล้วถึงชั้นที่ ${result.depth}`, `Thinking… depth ${result.depth} finished`)
                        : t('กำลังคิด…', 'Thinking…')}
                </span>
                <button
                  className="btn sm"
                  onClick={() => {
                    advice.stop();
                    onStop?.();
                  }}
                  disabled={!active || !result || !thinking}
                  aria-hidden={!active || !thinking}
                  tabIndex={active && thinking ? undefined : -1}
                >
                  {t('หยุดคิด', 'Stop')}
                </button>
              </div>
              <div className="hint-line" role="status">
                {active && result && result.moves.length > 0 ? (
                  <>
                    <span>
                      {t('แนะนำ', 'Suggested')} <b className="mono">{cellLabel(result.best)}</b>
                    </span>
                    <span className="muted small">
                      {t('คะแนน', 'score')} <span className="mono">{fmtScore(result.score)}</span> · {t('ลึก', 'depth')}{' '}
                      <span className="mono">{result.depth}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="muted">{active ? t('กำลังคิด…', 'Thinking…') : `${t('แนะนำ', 'Suggested')} —`}</span>
                    <span className="muted small">
                      {active ? '\u00a0' : `${t('คะแนน', 'score')} — · ${t('ลึก', 'depth')} —`}
                    </span>
                  </>
                )}
              </div>
            </>
          )}
          <details className="hint-about">
            <summary>{t('อ่านคำแนะนำอย่างไร', 'About suggestions')}</summary>
            <p className="muted small">{note}</p>
          </details>
        </>
      )}
    </div>
  );
}
