// The row that shows how far the engine is.
import type { CSSProperties } from 'react';
import { SECOND_MS } from '@gomoku/shared/time';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import type { Advice } from './useAdvice.ts';

interface Props {
  advice: Advice;
  /** the thinking time chosen */
  timeMs: number;
  /** shown instead while the advisor has nothing to do here */
  idleText?: string;
  /** the line of the progress goes away with the end of the search instead of staying gray */
  hidesProgress?: boolean;
  onStop: () => void;
}

/** What the advisor is doing: how far it is, how long it took, or what it waits for; and the button that stops it. */
export function ThinkingRow({ advice, timeMs, idleText, hidesProgress = false, onStop }: Props) {
  const { t, num } = useLang();
  const { result, thinking, runId } = advice;
  const text = () => {
    if (idleText !== undefined) return idleText;
    if (!result) return t('common.thinking');
    if (thinking) return t('common.thinkingDepthFinished', { depth: result.depth });
    return t('common.doneInS', { seconds: num(result.timeMs / SECOND_MS, 1) });
  };
  const run = { animationDuration: `${timeMs}ms`, '--run': `${timeMs}ms` } as CSSProperties;
  return (
    <div className={cx('thinking', !thinking && 'done', idleText !== undefined && 'idle')}>
      <div
        className="progress"
        role="progressbar"
        hidden={hidesProgress && !thinking}
        aria-label={t('common.thinkingLabel')}
      >
        <i key={runId} style={run} />
      </div>
      <span className="muted small">{text()}</span>
      <button
        className="btn sm"
        onClick={onStop}
        disabled={!result || !thinking}
        aria-hidden={!thinking}
        tabIndex={thinking ? undefined : -1}
      >
        {t('common.stop')}
      </button>
    </div>
  );
}
