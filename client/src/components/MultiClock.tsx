import { MULTI_CLOCK_MINUTES } from '@gomoku/shared/multiroom';
import { useLang } from '../i18n.tsx';

export function MultiClockOptions({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  const { t } = useLang();
  return (
    <div className="field">
      <span className="field-label" id="multi-game-time">
        {t('เวลาคิดรวมของแต่ละคน', 'Total thinking time per player')}
      </span>
      <div className="seg" role="group" aria-labelledby="multi-game-time">
        {MULTI_CLOCK_MINUTES.map((option) => (
          <button key={option} type="button" aria-pressed={minutes === option} onClick={() => onChange(option)}>
            {option === 0 ? t('ไม่จับเวลา', 'No clock') : t(`${option} นาที`, `${option} min`)}
          </button>
        ))}
      </div>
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

export function MultiClock({ ms }: { ms: number }) {
  const { t } = useLang();
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return (
    <span
      className={`clock mono ${ms < 30_000 ? 'low' : ''}`}
      title={ms === 0 ? t('หมดเวลา', 'Out of time') : undefined}
    >
      {time}
    </span>
  );
}
