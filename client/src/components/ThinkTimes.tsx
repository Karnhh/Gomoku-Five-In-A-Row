// How long the advisor may think: the choices in the advice box and on the Analyze page.
import { SECOND_MS } from '@gomoku/shared/time';
import { THINK_TIMES } from '../ai-worker/client.ts';
import { useLang } from '../i18n/index.tsx';
import { SlidingChoices } from './SlidingChoices.tsx';

/** A button for every choice. */
export function ThinkTimes({ timeMs, onTime }: { timeMs: number; onTime: (ms: number) => void }) {
  const { t } = useLang();
  return (
    <div className="field">
      <span className="field-label">{t('common.timeLimit')}</span>
      <SlidingChoices className="small fill" role="group" aria-label={t('common.timeLimit')}>
        {THINK_TIMES.map((ms) => (
          // seven in a row: a language with a long word for seconds shows the number alone
          <button
            key={ms}
            aria-pressed={timeMs === ms}
            aria-label={t('common.sec', { seconds: ms / SECOND_MS })}
            onClick={() => onTime(ms)}
          >
            {t('common.secChoice', { seconds: ms / SECOND_MS })}
          </button>
        ))}
      </SlidingChoices>
    </div>
  );
}
