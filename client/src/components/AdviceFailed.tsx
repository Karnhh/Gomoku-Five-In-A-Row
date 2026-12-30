// What the page says when the engine has failed.
import { useLang } from '../i18n/index.tsx';

/** The engine gave no answer; the player may ask again. */
export function AdviceFailed({ retry }: { retry: () => void }) {
  const { t } = useLang();
  return (
    <div className="notice small" role="status">
      {t('common.couldNotCalculateSuggestions')}{' '}
      <button className="btn sm" onClick={retry}>
        {t('common.retry')}
      </button>
    </div>
  );
}
