// Local games lose their position when the player leaves the page.
import { useCallback, useEffect } from 'react';
import { useLang } from './i18n.tsx';

/** Guards navigation and reloads. Returns the same confirmation check for in-game controls. */
export function useGameExit(inProgress: boolean) {
  const { t } = useLang();
  const canLeave = useCallback(
    () =>
      !inProgress || window.confirm(t('ออกจากเกมนี้ไหม? หมากที่วางไว้จะหายไป', 'Leave this game? Your moves will be lost.')),
    [inProgress, t],
  );
  useEffect(() => {
    if (!inProgress) return;
    function follow(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest('a') : null;
      if (a && a.target !== '_blank' && a.pathname !== location.pathname && !canLeave()) e.preventDefault();
    }
    function leave(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    document.addEventListener('click', follow, true);
    window.addEventListener('beforeunload', leave);
    return () => {
      document.removeEventListener('click', follow, true);
      window.removeEventListener('beforeunload', leave);
    };
  }, [canLeave, inProgress]);
  return canLeave;
}
