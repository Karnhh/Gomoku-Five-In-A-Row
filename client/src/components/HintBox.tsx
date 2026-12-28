import { useState } from 'react';
import type { SearchResult } from '@gomoku/ai/game-playing';
import { cellLabel } from '@gomoku/shared/rules';
import { SECOND_MS } from '@gomoku/shared/time';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import { AdviceFailed } from './AdviceFailed.tsx';
import { fmtScore } from './fmtScore.ts';
import { ThinkingRow } from './ThinkingRow.tsx';
import { ThinkTimes } from './ThinkTimes.tsx';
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

/**
 * The advice panel: the switch, the thinking time, and the suggested move with its score and depth.
 *
 * On a phone the box folds to one row (the switch, the suggested move, and a button that opens
 * the rest), with the progress as a thin line, so the board, the advice and the buttons under
 * it fit on one screen. Wider screens always show everything and never see the fold button.
 */
export function HintBox(props: Props) {
  const { t } = useLang();
  const { on, onToggle, timeMs, onTime, advice, active, onStop, idleText, note } = props;
  const [isOpen, setIsOpen] = useState(false);
  const best = active && advice.result?.moves.length ? advice.result : null;
  return (
    <div className={cx('card hint-box', isOpen && 'open')}>
      <div className="hint-head">
        <label className="check">
          <input type="checkbox" checked={on} onChange={(e) => onToggle(e.target.checked)} />
          <span className="label-long">{t('play.showNextMoveAdvice')}</span>
          {/* the folded row on a phone has room for a word, not a sentence */}
          <span className="label-short" aria-hidden="true">
            {t('play.advice')}
          </span>
        </label>
        {on && (
          <>
            <Peek best={best} failed={advice.failed} idleText={active ? undefined : (idleText ?? '')} />
            <button
              className="btn hint-more"
              aria-expanded={isOpen}
              aria-label={t('play.adviceDetails')}
              onClick={() => setIsOpen(!isOpen)}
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
              {t('common.thinkingTime')}
              {t('common.separator')}
              {t('common.sec', { seconds: timeMs / SECOND_MS })}
            </summary>
            <ThinkTimes timeMs={timeMs} onTime={onTime} />
          </details>
          {/* One shape in every state, so the panel never changes height and the buttons under it
              never jump: a status row (thinking, how long it took, or what it is waiting for), then
              two lines (the move, then its score and depth), whatever the numbers. */}
          {(active || idleText) && (
            <>
              <ThinkingRow
                advice={advice}
                timeMs={timeMs}
                idleText={active ? undefined : idleText}
                onStop={() => {
                  advice.stop();
                  onStop?.();
                }}
              />
              <Suggestion best={best} isWaiting={active && !advice.failed} isActive={active} />
            </>
          )}
          {active && advice.failed && <AdviceFailed retry={advice.retry} />}
          <details className="hint-about">
            <summary>{t('play.aboutSuggestions')}</summary>
            <p className="muted small">{note}</p>
          </details>
        </>
      )}
    </div>
  );
}

/** The news in the folded row. Screen readers hear the same from the lines below. */
function Peek({ best, failed, idleText }: { best: SearchResult | null; failed: boolean; idleText?: string }) {
  const { t } = useLang();
  const text = () => {
    if (idleText !== undefined) return idleText;
    if (best) return cellLabel(best.best) + t('common.separator') + fmtScore(best.score, t);
    return failed ? t('play.searchFailed') : t('common.thinking');
  };
  return (
    <span className={cx('hint-peek', best ? 'mono' : 'muted')} aria-hidden="true">
      {text()}
    </span>
  );
}

const NOTHING = '—';

interface SuggestionProps {
  best: SearchResult | null;
  /** a move will come */
  isWaiting: boolean;
  isActive: boolean;
}

/** Two lines: the move, then its score and depth. */
function Suggestion({ best, isWaiting, isActive }: SuggestionProps) {
  const { t, rich, num } = useLang();
  if (best)
    return (
      <div className="hint-line" role="status">
        <span>{rich('play.suggested', { move: <b className="mono">{cellLabel(best.best)}</b> })}</span>
        <span className="muted small">
          {rich('play.scoreAndDepth', {
            score: <span className="mono">{fmtScore(best.score, t)}</span>,
            depth: <span className="mono">{num(best.depth)}</span>,
          })}
        </span>
      </div>
    );
  return (
    <div className="hint-line" role="status">
      <span className="muted">{isWaiting ? t('common.thinking') : t('play.suggested', { move: NOTHING })}</span>
      <span className="muted small">
        {/* a space that keeps the height of the line */}
        {isActive ? '\u00a0' : t('play.scoreAndDepth', { score: NOTHING, depth: NOTHING })}
      </span>
    </div>
  );
}
