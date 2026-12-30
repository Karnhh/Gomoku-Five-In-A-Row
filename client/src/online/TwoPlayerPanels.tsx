// What two players in an online room ask each other: to take a move back, for a time-out, for another game.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { PAUSE_SECONDS } from '@gomoku/shared/room';
import type { RoomView } from '@gomoku/shared/room';
import { other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import ConfirmActions from '../components/ConfirmActions.tsx';
import Modal from '../components/Modal.tsx';
import { useColorName } from '../components/useColorName.ts';
import { useLang } from '../i18n/index.tsx';
import { answerPause, askForPause, sendRematch, sendResign, sendUndo } from './api.ts';
import type { Answer } from './api.ts';
import type { currentPause } from './roomSnapshot.ts';
import type { RoomConnection } from './useRoom.ts';

/** A time-out that is asked for or running. */
type Pause = NonNullable<ReturnType<typeof currentPause>>;
/** What the panels need of the way to the room. */
type Connection = Pick<RoomConnection<RoomView>, 'send' | 'busy'>;

interface RequestProps {
  /** who asked */
  by: Player;
  /** null for a spectator */
  you: Player | null;
  busy: boolean;
  onAnswer: (answer: Answer) => void;
  /** what the player who asked reads, the one who has to answer, and a spectator */
  texts: { mine: ReactNode; theirs: ReactNode; watching: ReactNode };
}

/** A request that waits for an answer. */
function PendingRequest({ by, you, busy, onAnswer, texts }: RequestProps) {
  const { t } = useLang();
  if (you === null) return <div className="callout ask">{texts.watching}</div>;
  if (by === you) {
    return (
      <div className="callout ask">
        <span>{texts.mine}</span>
        <button className="btn sm" onClick={() => onAnswer('cancel')}>
          {t('online.cancelRequest')}
        </button>
      </div>
    );
  }
  return (
    <div className="callout ask">
      <span>{texts.theirs}</span>
      <ConfirmActions
        cancelLabel={t('online.decline')}
        confirmLabel={t('online.accept')}
        onCancel={() => onAnswer('decline')}
        onConfirm={() => onAnswer('accept')}
        disabled={busy}
      />
    </div>
  );
}

/** Somebody asks to take back the last move. */
export function UndoRequest({ by, you, connection }: { by: Player; you: Player | null; connection: Connection }) {
  const { t } = useLang();
  const colorName = useColorName();
  return (
    <PendingRequest
      by={by}
      you={you}
      busy={connection.busy}
      onAnswer={(answer) => void connection.send((seat) => sendUndo(seat, answer))}
      texts={{
        mine: t('online.undoRequestedWaitingForYour'),
        theirs: t('online.yourFriendAsksToTake'),
        watching: t('online.askedToTakeBackMove', { color: colorName(by) }),
      }}
    />
  );
}

/** Somebody asks for a time-out. */
export function PauseRequest({ pause, you, connection }: { pause: Pause; you: Player | null; connection: Connection }) {
  const { t } = useLang();
  const colorName = useColorName();
  const { by, seconds, secondsLeft: left } = pause;
  return (
    <PendingRequest
      by={by}
      you={you}
      busy={connection.busy}
      onAnswer={(answer) => void connection.send((seat) => answerPause(seat, answer))}
      texts={{
        mine: t('online.askedForSecondTimeOutWaitingFor', { seconds, left }),
        theirs: (
          <>
            {t('online.yourFriendAsksForSecond', { seconds, left })}
            <br />
            <small className="muted">{t('online.playGoesOnMeanwhile')}</small>
          </>
        ),
        watching: t('online.askedForSecondTimeOut', { color: colorName(by), seconds }),
      }}
    />
  );
}

/** Lies over the page while both clocks stand still. */
export function PauseOverlay({ pause, you }: { pause: Pause; you: Player | null }) {
  const { t } = useLang();
  const colorName = useColorName();
  const { by, seconds, secondsLeft } = pause;
  const whoAsked = () => {
    if (you === null) return t('online.askedForSecondTimeOut', { color: colorName(by), seconds });
    return by === you
      ? t('online.youAskedForSecondTime', { seconds })
      : t('online.yourFriendAskedForSecond', { seconds });
  };
  return (
    <Modal className="pause-overlay" description="pause-message" label={t('online.timeOut')}>
      <div className="pause-card" id="pause-message" tabIndex={-1}>
        <span className="tag">{t('online.timeOut')}</span>
        <div className="pause-count mono" aria-live="off">
          {secondsLeft}
        </div>
        <p>{whoAsked()}</p>
        <p className="muted small">{t('online.bothClocksAreStoppedBoard')}</p>
      </div>
    </Modal>
  );
}

/** The slider for the length of a time-out moves in steps of so many seconds. */
const PAUSE_STEP_S = 5;

interface PauseFormProps {
  seconds: number;
  onSeconds: (seconds: number) => void;
  busy: boolean;
  onCancel: () => void;
  onSend: () => void;
}

/** Asks how long the time-out should be. */
function PauseForm({ seconds, onSeconds, busy, onCancel, onSend }: PauseFormProps) {
  const { t } = useLang();
  return (
    <div className="callout ask pause-form">
      <label className="pause-range">
        <span>{t('online.stopClocksForSeconds', { seconds })}</span>
        <input
          type="range"
          min={PAUSE_SECONDS.min}
          max={PAUSE_SECONDS.max}
          step={PAUSE_STEP_S}
          value={seconds}
          onChange={(event) => onSeconds(Number(event.target.value))}
          aria-label={t('online.lengthOfTimeOutSeconds')}
        />
        <small className="muted">{t('online.yourFriendHas5Seconds')}</small>
      </label>
      <ConfirmActions confirmLabel={t('online.sendRequest')} onCancel={onCancel} onConfirm={onSend} disabled={busy} />
    </div>
  );
}

interface ActionsProps {
  room: RoomView;
  you: Player;
  /** a time-out is asked for or running */
  hasPause: boolean;
  /** the length of the next time-out; the page keeps the choice for all games */
  pauseSeconds: number;
  onPauseSeconds: (seconds: number) => void;
  connection: Connection;
}

/** The buttons of a player during a game, and the questions behind them. */
export function GameActions(actions: ActionsProps) {
  const { room, you, hasPause, pauseSeconds, onPauseSeconds, connection } = actions;
  const { send, busy } = connection;
  const { t } = useLang();
  const [isResigning, setIsResigning] = useState(false);
  const [isAskingPause, setIsAskingPause] = useState(false);
  const youMovedLast = room.moves.length > 0 && other(room.turn) === you;
  return (
    <>
      <div className="play-actions">
        <button
          className="btn"
          disabled={!youMovedLast || room.undoBy !== null}
          onClick={() => void send((seat) => sendUndo(seat, 'request'))}
        >
          {t('online.askToUndo')}
        </button>
        <button className="btn" disabled={isResigning} onClick={() => setIsResigning(true)}>
          {t('common.resign')}
        </button>
        <button className="btn wide" disabled={isAskingPause || hasPause} onClick={() => setIsAskingPause(true)}>
          {t('online.askForTimeOut')}
        </button>
      </div>
      {isAskingPause && !hasPause && (
        <PauseForm
          seconds={pauseSeconds}
          onSeconds={onPauseSeconds}
          busy={busy}
          onCancel={() => setIsAskingPause(false)}
          onSend={() => {
            setIsAskingPause(false);
            void send((seat) => askForPause(seat, pauseSeconds));
          }}
        />
      )}
      {isResigning && (
        <div className="callout ask danger">
          <span>{t('online.resignThisGame')}</span>
          <ConfirmActions
            confirmLabel={t('online.yesResign')}
            onCancel={() => setIsResigning(false)}
            onConfirm={() => {
              setIsResigning(false);
              void send(sendResign);
            }}
            disabled={busy}
          />
        </div>
      )}
    </>
  );
}

interface RematchProps {
  /** who asked for another game */
  by: Player | null;
  you: Player;
  connection: Connection;
  onCancel: () => void;
}

/** After a game, in the place of its buttons, which stays on screen. */
export function RematchOffer({ by, you, connection: { send, busy }, onCancel }: RematchProps) {
  const { t } = useLang();
  const isAsked = by !== null;
  return (
    <div className="play-actions">
      <div className="callout ask">
        {by === you ? (
          <>
            <span>{t('online.rematchRequestedWaitingForYour')}</span>
            <button className="btn sm" disabled={busy} onClick={onCancel}>
              {t('online.cancelRequest')}
            </button>
          </>
        ) : (
          <>
            <span>{isAsked ? t('online.yourFriendWantsRematchColors') : t('online.playAgainWithColorsSwapped')}</span>
            <button className="btn sm primary" onClick={() => void send(sendRematch)}>
              {isAsked ? t('online.acceptRematch') : t('online.askForRematch')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
