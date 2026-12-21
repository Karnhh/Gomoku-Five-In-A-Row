import { MULTI_CLOCK_MINUTES } from '@gomoku/shared/multiroom';
import { useLang } from '../i18n.tsx';
import { SlidingChoices } from './SlidingChoices.tsx';

export function MultiClockOptions({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  const { t } = useLang();
  return (
    <div className="field">
      <span className="field-label" id="multi-game-time">
        {t('เวลาคิดรวมของแต่ละคน', 'Total thinking time per player')}
      </span>
      <SlidingChoices role="group" aria-labelledby="multi-game-time">
        {MULTI_CLOCK_MINUTES.map((option) => (
          <button key={option} type="button" aria-pressed={minutes === option} onClick={() => onChange(option)}>
            {option === 0 ? t('ไม่จับเวลา', 'No clock') : t(`${option} นาที`, `${option} min`)}
          </button>
        ))}
      </SlidingChoices>
      {minutes > 0 && (
        <p className="muted small">
          {t(
            'นาฬิกาเดินเฉพาะตาของคุณ เวลาหมดจะไม่ได้เดินต่อ แต่หมากเดิมยังอยู่',
            'Your clock runs on your turn. If time runs out, you stop playing and your stones stay on the board.',
          )}
        </p>
      )}
    </div>
  );
}
