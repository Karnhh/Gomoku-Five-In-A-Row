import { MULTI_CLOCK_MINUTES } from '@gomoku/shared/multiroom';
import { useLang } from '../i18n/index.tsx';
import { SlidingChoices } from './SlidingChoices.tsx';

export function MultiClockOptions({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  const { t } = useLang();
  return (
    <div className="field">
      <span className="field-label" id="multi-game-time">
        {t('common.totalThinkingTimePerPlayer')}
      </span>
      <SlidingChoices role="group" aria-labelledby="multi-game-time">
        {MULTI_CLOCK_MINUTES.map((option) => (
          <button key={option} type="button" aria-pressed={minutes === option} onClick={() => onChange(option)}>
            {option === 0 ? t('common.noClock') : t('common.min', { minutes: option })}
          </button>
        ))}
      </SlidingChoices>
      {minutes > 0 && <p className="muted small">{t('multiplayer.yourClockRunsOnYour')}</p>}
    </div>
  );
}
