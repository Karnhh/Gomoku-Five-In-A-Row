import { SECOND_MS } from '@gomoku/shared/time';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';

/** With less than this the clock warns. */
const LOW_MS = 30 * SECOND_MS;

export function Clock({ ms }: { ms: number }) {
  const { t } = useLang();
  const seconds = Math.max(0, Math.ceil(ms / SECOND_MS));
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return (
    <span className={cx('clock mono', ms < LOW_MS && 'low')} title={ms === 0 ? t('common.outOfTime') : undefined}>
      {time}
    </span>
  );
}
