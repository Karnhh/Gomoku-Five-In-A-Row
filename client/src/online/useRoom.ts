import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../i18n/index.tsx';
import { useGameClock } from '../local/useGameClock.ts';
import { useUnsavedWork } from '../newVersion.ts';
import { PollPace } from './pollPace.ts';
import type { PacedRoom } from './pollPace.ts';
import type { Seat } from './roomApi.ts';
import type { RoomKind } from './roomKinds.ts';
import { RoomLink } from './roomLink.ts';
import { acceptRoom } from './roomSnapshot.ts';
import type { RoomSnapshot } from './roomSnapshot.ts';
import type { RoomAction, RoomProblem } from './roomTransport.ts';
import { seatKey } from './seat.ts';

/** Sends something the player does. False if it did not reach the room or the room refused it. */
export type Send<View> = (action: (seat: Seat) => Promise<RoomAction<View>>) => Promise<boolean>;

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

/** The room behind a code: what the server last said, and the way to answer. The same rules apply to both kinds. */
export function useRoom<View extends PacedRoom>(kind: RoomKind<View>, code: string) {
  const navigate = useNavigate();
  const { t } = useLang();
  const [room, setRoom] = useState<RoomSnapshot<View> | null>(null);
  const acting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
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

  useEffect(() => {
    const link = new RoomLink(code, kind, pace, {
      onRoom: accept,
      onProblem: setProblem,
      onKey: setToken,
      onSaved: setSaved,
      onOtherKind: (path) => void navigate(path + code, { replace: true }),
      isActing: () => acting.current,
    });
    link.start();
    return () => link.stop();
  }, [code, kind, pace, accept, navigate, revision]);

  function retry() {
    setProblem(null);
    setRevision((n) => n + 1);
  }

  const seat = useMemo(() => ({ code, token }), [code, token]);

  // The exit dialog and Ready controls share the same pending action.
  const send: Send<View> = async (action) => {
    if (acting.current) return false;
    acting.current = true;
    setBusy(true);
    setNotice('');
    try {
      const result = await action(seat);
      if (result.room) accept(result.room);
      if (!result.ok)
        setNotice(result.status ? t('online.roomHasChangedPleaseTry') : t('online.couldNotConnectPleaseTry'));
      return result.ok;
    } catch {
      setNotice(t('online.couldNotConnectPleaseTry'));
      return false;
    } finally {
      acting.current = false;
      setBusy(false);
    }
  };

  const tick = useGameClock(room?.status === 'playing' && kind.isTimed(room));
  const connection: RoomConnection<View> = { seat, saved, problem, retry, send, busy, notice };
  /** `now` is the time of the latest tick or answer, whichever came last. */
  return { room, now: Math.max(tick, room?.receivedAt ?? 0), connection };
}
