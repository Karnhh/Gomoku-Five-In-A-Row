// Nobody loses a game by accident: whoever is about to leave one is asked first.
import { useCallback, useEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import type { BlockerFunction } from 'react-router-dom';
import ConfirmActions from './components/ConfirmActions.tsx';
import { useLang } from './i18n/index.tsx';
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

  /** Goes on with `next`, after a question if a game is on. */
  function requestExit(next: () => void) {
    if (inProgress) setAction(() => next);
    else next();
  }

  /** The answer to the question. */
  function decide(leave: boolean) {
    setAction(null);
    if (blocker.state === 'blocked') {
      if (leave) blocker.proceed();
      else blocker.reset();
    } else if (leave) {
      action?.();
    }
  }

  const title = t('common.leaveThisGame');
  const isAsking = action !== null || blocker.state === 'blocked';
  const exitDialog = isAsking && (
    <Modal className="exit-dialog" label={title} description="exit-message" onCancel={() => decide(false)}>
      <h2>{title}</h2>
      <p id="exit-message">{t('common.leavingNowWillDiscardYour')}</p>
      <ConfirmActions
        cancelLabel={t('common.keepPlaying')}
        confirmLabel={t('common.leaveGame')}
        onCancel={() => decide(false)}
        onConfirm={() => decide(true)}
      />
    </Modal>
  );
  return { requestExit, exitDialog };
}
