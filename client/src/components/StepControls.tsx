// The buttons of the demos on the learning pages.
import type { ReactNode } from 'react';
import { useLang } from '../i18n/index.tsx';

interface Props {
  step: number;
  last: number;
  onStep: (step: number) => void;
  /** also offer a way straight to the last step */
  skip?: boolean;
  /** where the demo is, in words */
  children: ReactNode;
}

/** The buttons under a demo that is walked through step by step. */
export function StepControls({ step, last, onStep, skip = false, children }: Props) {
  const { t } = useLang();
  return (
    <div className="widget-controls">
      <button className="btn" onClick={() => onStep(Math.max(0, step - 1))} disabled={step === 0}>
        {t('common.back')}
      </button>
      <button className="btn primary" onClick={() => onStep(Math.min(last, step + 1))} disabled={step >= last}>
        {t('common.next')}
      </button>
      {skip && (
        <button className="btn" onClick={() => onStep(last)} disabled={step >= last}>
          {t('learn.skipToEnd')}
        </button>
      )}
      <button className="btn" onClick={() => onStep(0)} disabled={step === 0}>
        {t('common.restart')}
      </button>
      <span className="muted small">{children}</span>
    </div>
  );
}
