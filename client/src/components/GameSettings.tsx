// The settings that a card for a new game folds away.
import type { ReactNode } from 'react';
import { useLang } from '../i18n/index.tsx';

/** Multiplayer already shows the clock above this disclosure. */
export function GameSettings({ minutes, children }: { minutes?: number; children: ReactNode }) {
  const { t } = useLang();
  return (
    <details className="game-settings">
      <summary>
        {t('play.gameSettings')}
        {minutes !== undefined && (
          <>
            {t('common.separator')}
            {minutes ? t('play.minEach', { minutes }) : t('play.untimed')}
          </>
        )}
      </summary>
      <div className="settings-body">{children}</div>
    </details>
  );
}
