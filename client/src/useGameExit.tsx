import { useCallback, useEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import type { BlockerFunction } from 'react-router-dom';
import { useLang } from './i18n.tsx';
import Modal from './components/Modal.tsx';

/** One confirmation for local resets and route changes, including history navigation. */
export function useGameExit(inProgress: boolean) {
  const { t } = useLang();
  const blocker = useBlocker(
    useCallback<BlockerFunction>(
      ({ currentLocation, nextLocation }) => inProgress && currentLocation.pathname !== nextLocation.pathname,
      [inProgress],
    ),
  );
  const [action, setAction] = useState<(() => void) | null>(null);

  // Closing or reloading the document cannot wait for an in-app dialog.
  useEffect(() => {
    if (!inProgress) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [inProgress]);

  function requestExit(next: () => void) {
    if (inProgress) setAction(() => next);
    else next();
  }

  function decide(leave: boolean) {
    setAction(null);
    if (blocker.state === 'blocked') {
      if (leave) blocker.proceed();
      else blocker.reset();
    } else if (leave) action?.();
  }

  const title = t('ออกจากเกมนี้ไหม?', 'Leave this game?');
  const exitDialog = (action || blocker.state === 'blocked') && (
    <Modal className="exit-dialog" label={title} description="exit-message" onCancel={() => decide(false)}>
      <h2>{title}</h2>
      <p id="exit-message">{t('ถ้าออกตอนนี้ หมากที่วางไว้จะหายไป', 'Leaving now will discard your moves.')}</p>
      <div className="exit-actions">
        <button className="btn primary" onClick={() => decide(false)}>
          {t('เล่นต่อ', 'Keep playing')}
        </button>
        <button className="btn" onClick={() => decide(true)}>
          {t('ออกจากเกม', 'Leave game')}
        </button>
      </div>
    </Modal>
  );
  return { requestExit, exitDialog };
}
