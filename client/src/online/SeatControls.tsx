import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isRoomCode } from '@gomoku/shared/room';
import Modal from '../components/Modal.tsx';
import ConfirmActions from '../components/ConfirmActions.tsx';
import { useLang } from '../i18n/index.tsx';
import { forgetToken, loadToken } from './seat.ts';

/** Both lobbies and shared links show the same notice before taking a seat. */
export function OnlineNotice() {
  const { t } = useLang();
  return (
    <p className="muted small">
      {t('online.onlineGamesRecordMovesTiming')}{' '}
      <Link className="inline-link" to="/manual#privacy">
        {t('online.details')}
      </Link>
    </p>
  );
}

/** A new visitor following a shared link should see the notice before the first join request. */
export function RoomEntry({ code, children }: { code: string; children: ReactNode }) {
  const { t } = useLang();
  const [enter, setEnter] = useState(() => !!loadToken(code));
  if (enter) return children;
  return (
    <main className="page">
      {isRoomCode(code) ? (
        <>
          <h1>{t('online.joinRoomCode', { code })}</h1>
          <OnlineNotice />
        </>
      ) : (
        <h1>{t('online.invalidRoomCode')}</h1>
      )}
      <div className="hero-actions">
        {isRoomCode(code) && (
          <button className="btn primary" onClick={() => setEnter(true)}>
            {t('online.joinRoom')}
          </button>
        )}
        <Link className="btn" to="/play">
          {t('online.backToPlay')}
        </Link>
      </div>
    </main>
  );
}

export function RoomsDisabled({ retry }: { retry: () => void }) {
  const { t } = useLang();
  return (
    <main className="page">
      <h1>{t('online.onlineRoomsAreUnavailable')}</h1>
      <div className="hero-actions">
        <button className="btn primary" onClick={retry}>
          {t('common.tryAgain')}
        </button>
        <Link className="btn" to="/play">
          {t('online.backToPlay')}
        </Link>
      </div>
    </main>
  );
}

/** Leaving the page never resigns or withdraws a player from a game. */
export function RoomFooter({
  code,
  token,
  saved,
  back,
  busy,
  cancelReady,
  timed = false,
  children,
}: {
  code: string;
  token: string | null;
  saved: boolean;
  back: string;
  busy: boolean;
  cancelReady?: () => Promise<boolean>;
  timed?: boolean;
  children: ReactNode;
}) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [choice, setChoice] = useState<'stay' | 'leave' | 'forget'>('stay');
  const remove = choice === 'forget';
  const cancel = () => setChoice('stay');
  const label = t('online.leaveRoom');
  const title = t('online.leaveRoomQuestion', { code });

  async function leave() {
    // Keep the seat and stay in the room if the game started or the request failed.
    if (cancelReady && !(await cancelReady())) {
      cancel();
      return;
    }
    if (remove && token && !forgetToken(code, token)) {
      window.alert(t('online.couldNotVerifyThatYour'));
    }
    navigate(back, { replace: true });
  }

  return (
    <div className="room-footer">
      <span className="muted small">{children}</span>
      {token === null ? (
        <Link className="btn sm" to={back} replace>
          {label}
        </Link>
      ) : (
        <button className="btn sm" disabled={busy} onClick={() => setChoice('leave')}>
          {label}
        </button>
      )}
      {token !== null && choice !== 'stay' && (
        <Modal
          className="exit-dialog"
          label={title}
          description="room-exit-message"
          onCancel={busy ? undefined : cancel}
        >
          <h2>{title}</h2>
          <p id="room-exit-message" aria-live="polite">
            {remove
              ? t('online.yourSeatStaysReservedCode')
              : saved
                ? t('online.useThisRoomCodeIn')
                : t('online.yourBrowserCouldntSaveYour')}
            {cancelReady && t('online.leavingCancelsYourConfirmation')}
            {timed && t('online.gameClockKeepsRunning')}
          </p>
          <label className="check">
            <input
              type="checkbox"
              disabled={busy}
              checked={remove}
              onChange={(event) => setChoice(event.target.checked ? 'forget' : 'leave')}
            />
            <span>{t('online.removeMySavedAccessOn')}</span>
          </label>
          <ConfirmActions
            disabled={busy}
            confirmLabel={remove ? t('online.removeAndLeave') : label}
            onCancel={cancel}
            onConfirm={leave}
          />
        </Modal>
      )}
    </div>
  );
}
