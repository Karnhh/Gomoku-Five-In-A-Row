// How a visitor gets into a room and out of it.
import { useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isRoomCode } from '@gomoku/shared/room';
import { Check } from '../components/Check.tsx';
import Modal from '../components/Modal.tsx';
import ConfirmActions from '../components/ConfirmActions.tsx';
import { useLang } from '../i18n/index.tsx';
import { forgetToken, loadToken } from './seat.ts';
import type { RoomConnection } from './useRoom.ts';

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

/** The page of a room. A new visitor following a shared link sees the notice before the first join request. */
export function RoomEntry({ room: Room }: { room: ComponentType<{ code: string }> }) {
  const code = (useParams().code ?? '').toUpperCase();
  return <Entrance key={code} code={code} room={Room} />;
}

function Entrance({ code, room: Room }: { code: string; room: ComponentType<{ code: string }> }) {
  const { t } = useLang();
  const [isIn, setIsIn] = useState(() => !!loadToken(code));
  if (isIn) return <Room code={code} />;
  const isPossible = isRoomCode(code);
  return (
    <main className="page">
      <h1>{isPossible ? t('online.joinRoomCode', { code }) : t('online.invalidRoomCode')}</h1>
      {isPossible && <OnlineNotice />}
      <div className="hero-actions">
        {isPossible && (
          <button className="btn primary" onClick={() => setIsIn(true)}>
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

interface FooterProps {
  connection: Pick<RoomConnection<unknown>, 'seat' | 'saved' | 'busy'>;
  /** a spectator leaves without a question */
  isSeated: boolean;
  /** the page to go back to */
  back: string;
  /** withdraws the player's confirmation or request for the next game, if there is one */
  cancelReady?: () => Promise<boolean>;
  /** a clock keeps running while the player is away */
  isTimed?: boolean;
  children: ReactNode;
}

/** Leaving the page never resigns or withdraws a player from a game. */
export function RoomFooter({ connection, isSeated, back, cancelReady, isTimed = false, children }: FooterProps) {
  const { t } = useLang();
  const [isLeaving, setIsLeaving] = useState(false);
  return (
    <div className="room-footer">
      <span className="muted small">{children}</span>
      {isSeated ? (
        <button className="btn sm" disabled={connection.busy} onClick={() => setIsLeaving(true)}>
          {t('online.leaveRoom')}
        </button>
      ) : (
        <Link className="btn sm" to={back} replace>
          {t('online.leaveRoom')}
        </Link>
      )}
      {isSeated && isLeaving && (
        <LeaveDialog {...{ connection, back, cancelReady, isTimed }} onStay={() => setIsLeaving(false)} />
      )}
    </div>
  );
}

type LeaveProps = Omit<FooterProps, 'isSeated' | 'children'> & { onStay: () => void };

function LeaveDialog({ connection: { seat, saved, busy }, back, cancelReady, isTimed, onStay }: LeaveProps) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [forget, setForget] = useState(false);
  const title = t('online.leaveRoomQuestion', { code: seat.code });
  const kept = saved ? t('online.useThisRoomCodeIn') : t('online.yourBrowserCouldntSaveYour');

  async function leave() {
    // Keep the seat and stay in the room if the game started or the request failed.
    if (cancelReady && !(await cancelReady())) {
      onStay();
      return;
    }
    if (forget && !forgetToken(seat.code, seat.token)) window.alert(t('online.couldNotVerifyThatYour'));
    void navigate(back, { replace: true });
  }

  return (
    <Modal className="exit-dialog" label={title} description="room-exit-message" onCancel={busy ? undefined : onStay}>
      <h2>{title}</h2>
      <p id="room-exit-message" aria-live="polite">
        {forget ? t('online.yourSeatStaysReservedCode') : kept}
        {cancelReady && t('online.leavingCancelsYourConfirmation')}
        {isTimed && t('online.gameClockKeepsRunning')}
      </p>
      <Check disabled={busy} checked={forget} onChange={setForget}>
        {t('online.removeMySavedAccessOn')}
      </Check>
      <ConfirmActions
        disabled={busy}
        confirmLabel={forget ? t('online.removeAndLeave') : t('online.leaveRoom')}
        onCancel={onStay}
        onConfirm={() => void leave()}
      />
    </Modal>
  );
}
