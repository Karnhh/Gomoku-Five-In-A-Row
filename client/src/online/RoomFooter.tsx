// The way out of a room.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check } from '../components/Check.tsx';
import Modal from '../components/Modal.tsx';
import ConfirmActions from '../components/ConfirmActions.tsx';
import { useLang } from '../i18n/index.tsx';
import { forgetToken } from './seat.ts';
import { useNavigateFromHere } from './useNavigateFromHere.ts';
import type { RoomConnection } from './useRoom.ts';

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

/** Asks whether to leave, and whether to give up the seat on this device. */
function LeaveDialog({ connection: { seat, saved, busy }, back, cancelReady, isTimed, onStay }: LeaveProps) {
  const { t } = useLang();
  const navigate = useNavigateFromHere();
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
    navigate(back, { replace: true });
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
