import type { ReactNode } from 'react';
import { useLang } from '../i18n.tsx';

/** Multiplayer already shows the clock above this disclosure. */
export function GameSettings({ minutes, children }: { minutes?: number; children: ReactNode }) {
  const { t } = useLang();
  return (
    <details className="game-settings">
      <summary>
        {t('ตั้งค่าเกม', 'Game settings')}
        {minutes !== undefined && (
          <>
            {' · '}
            {minutes ? t(`คนละ ${minutes} นาที`, `${minutes} min each`) : t('ไม่จับเวลา', 'Untimed')}
          </>
        )}
      </summary>
      <div className="settings-body">{children}</div>
    </details>
  );
}
