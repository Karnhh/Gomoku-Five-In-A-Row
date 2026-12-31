// The state of a room page.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../i18n/index.tsx';
import { useGameClock } from '../local/useGameClock.ts';
import { useUnsavedWork } from '../newVersion.ts';
import { PollPace } from './pollPace.ts';
import type { PacedRoom } from './pollPace.ts';
import type { Actor, Seat } from './roomApi.ts';
import type { RoomKind } from './roomKinds.ts';
import { RoomLink } from './roomLink.ts';
import { acceptRoom } from './roomSnapshot.ts';
import type { RoomSnapshot } from './roomSnapshot.ts';
import { NO_CONNECTION } from './roomTransport.ts';
import type { RoomAction, RoomProblem } from './roomTransport.ts';
import { seatKey } from './seat.ts';

/** Sends something the player does. False if it did not reach the room or the room refused it. */
type Send<View> = (action: (seat: Actor) => Promise<RoomAction<View>>) => Promise<boolean>;

/** The way of a page to its room, whatever kind it is. */
export interface RoomConnection<View> {
  seat: Seat;
  /** false if the browser could not keep the key to the seat */
  saved: boolean;
  problem: RoomProblem | null;
  retry: () => void;
  send: Send<View>;
  /** an action is on its way */
  busy: boolean;
  /** why the last action failed, in words */
  notice: string;
}

/**
 * Sends one action after the other and says in words why one failed. Each goes out with the version of the room that was
 * on screen when it was chosen.
 */
function useRoomActions<View>({ code, token, version }: Actor, accept: (room: View) => void) {
  const { t } = useLang();
  // The exit dialog and Ready controls share the same pending action.
  const acting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const send: Send<View> = async (action) => {
    if (acting.current) return false;
    acting.current = true;
    setBusy(true);
    setNotice('');
    try {
      const result = await action({ code, token, version });
      if (result.room) accept(result.room);
      if (!result.ok) {
        setNotice(
          result.status === NO_CONNECTION ? t('online.couldNotConnectPleaseTry') : t('online.roomHasChangedPleaseTry'),
        );
      }
      return result.ok;
    } catch {
      setNotice(t('online.couldNotConnectPleaseTry'));
      return false;
    } finally {
      acting.current = false;
      setBusy(false);
    }
  };

  return { send, busy, notice, isActing: useCallback(() => acting.current, []) };
}

/** The room behind a code: what the server last said, and the way to answer. The same rules apply to both kinds. */
export function useRoom<View extends PacedRoom>(kind: RoomKind<View>, code: string) {
  const navigate = useNavigate();
  const [room, setRoom] = useState<RoomSnapshot<View> | null>(null);
  const [token, setToken] = useState(() => seatKey(code));
  const [saved, setSaved] = useState(true);
  useUnsavedWork(!saved); // the seat is known to this page only
  const [problem, setProblem] = useState<RoomProblem | null>(null);
  const [revision, setRevision] = useState(0);
  const [pace] = useState(() => new PollPace(performance.now()));
  const accept = useCallback(
    (latest: View) => {
      const now = performance.now();
      pace.saw(latest, now);
      setRoom((previous) => acceptRoom(previous, latest, now));
    },
    [pace],
  );
  const seat = useMemo(() => ({ code, token }), [code, token]);
  const { isActing, ...actions } = useRoomActions({ ...seat, version: room?.version }, accept);

  useEffect(() => {
    const link = new RoomLink(code, kind, pace, {
      onRoom: accept,
      onProblem: setProblem,
      onKey: setToken,
      onSaved: setSaved,
      onOtherKind: (path) => void navigate(path + code, { replace: true }),
      isActing,
    });
    link.start();
    return () => link.stop();
  }, [code, kind, pace, accept, navigate, isActing, revision]);

  function retry() {
    setProblem(null);
    setRevision((count) => count + 1);
  }

  const tick = useGameClock(room?.status === 'playing' && kind.isTimed(room));
  const connection: RoomConnection<View> = { seat, saved, problem, retry, ...actions };
  /** `now` is the time of the latest tick or answer, whichever came last. */
  return { room, now: Math.max(tick, room?.receivedAt ?? 0), connection };
}
