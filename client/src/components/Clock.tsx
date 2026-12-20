import { useLang } from '../i18n.tsx';

export function Clock({ ms }: { ms: number }) {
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
