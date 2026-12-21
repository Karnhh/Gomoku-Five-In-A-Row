import { useState } from 'react';
import type { CSSProperties } from 'react';
import { cellLabel } from '@gomoku/shared/rules';
import { THINK_TIMES } from '../ai-worker/client.ts';
import { useLang } from '../i18n.tsx';
import { fmtScore } from './SubTreeView.tsx';
import { SlidingChoices } from './SlidingChoices.tsx';
import type { Advice } from './useAdvice.ts';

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
      : advice.failed
        ? t('คำนวณไม่สำเร็จ', 'Search failed')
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
              className="btn hint-more"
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
              <SlidingChoices className="small fill" role="group" aria-label={t('เวลาคิด', 'Time limit')}>
                {THINK_TIMES.map((ms) => (
                  <button key={ms} aria-pressed={timeMs === ms} onClick={() => onTime(ms)}>
                    {ms / 1000}s
                  </button>
                ))}
              </SlidingChoices>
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
                    <span className="muted">
                      {active && !advice.failed ? t('กำลังคิด…', 'Thinking…') : `${t('แนะนำ', 'Suggested')} —`}
                    </span>
                    <span className="muted small">
                      {active ? '\u00a0' : `${t('คะแนน', 'score')} — · ${t('ลึก', 'depth')} —`}
                    </span>
                  </>
                )}
              </div>
            </>
          )}
          {active && advice.failed && (
            <div className="notice small" role="status">
              {t('คำนวณคำแนะนำไม่สำเร็จ', 'Could not calculate suggestions')}{' '}
              <button className="btn sm" onClick={advice.retry}>
                {t('ลองอีกครั้ง', 'Retry')}
              </button>
            </div>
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
