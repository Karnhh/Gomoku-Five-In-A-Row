import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../i18n/index.tsx';
import { useUnsavedWork } from '../newVersion.ts';
import { PollPace, TICK_MS } from './pollPace.ts';
import type { PacedRoom } from './pollPace.ts';
import { roomProblem } from './roomTransport.ts';
import type { RoomAction, RoomProblem } from './roomTransport.ts';
import { forgetToken, saveToken, seatKey } from './seat.ts';

type Join = (code: string, key: string) => Promise<{ token: string } | { spectator: true }>;
type Read<T> = (code: string, token: string | null) => Promise<T>;

/** Signs that somebody is at the page. */
const STIRS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'focus'];

/** The same retry, seat and expiry rules apply to both kinds of room. */
export function useRoomConnection<T extends PacedRoom>(
  code: string,
  join: Join,
  read: Read<T>,
  readOther: Read<unknown>,
  otherPath: string,
  show: (room: T) => void,
) {
  const navigate = useNavigate();
  const { t } = useLang();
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
    (room: T) => {
      pace.saw(room, performance.now());
      show(room);
    },
    [pace, show],
  );

  useEffect(() => {
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let interval: ReturnType<typeof setInterval> | undefined;
    let reading = false;
    let joined = false; // before that a poll would ask as a stranger
    let key = seatKey(code);

    function failed(error: unknown, joining: boolean) {
      if (!alive) return;
      const reason = roomProblem(error);
      setProblem(reason);
      if (reason === 'network') {
        if (joining) retry = setTimeout(attempt, 2000);
        return;
      }
      // Stop on a confirmed expiry or explicit shutdown. Disabled rooms may reopen.
      alive = false;
      clearInterval(interval);
      if (reason === 'notfound') forgetToken(code, key);
    }

    async function poll() {
      if (!alive || reading || acting.current) return;
      reading = true;
      pace.asked(performance.now());
      try {
        const view = await read(code, key);
        if (alive) {
          accept(view);
          setProblem(null);
        }
      } catch (error) {
        failed(error, false);
      } finally {
        reading = false;
      }
    }

    function tick() {
      if (pace.due(document.hidden, performance.now())) void poll();
    }

    /** Whoever comes back sees the room as it is now, not as it was up to three seconds ago. */
    function stir() {
      const now = performance.now();
      const slow = pace.slow(document.hidden, now);
      pace.stirred(now);
      if (slow && joined) void poll();
    }

    function turnedUp() {
      if (document.hidden) return;
      pace.stirred(performance.now());
      if (joined) void poll();
    }

    async function attempt() {
      try {
        const result = await join(code, key);
        if (!alive) return;
        if ('token' in result) {
          key = result.token;
          setSaved(saveToken(code, key));
        } else if (result.spectator === true) {
          // Spectators only need an in-memory key while polling.
          forgetToken(code, key);
        } else throw new Error('invalid join response');
        setToken(key);
        joined = true;
        interval = setInterval(tick, TICK_MS);
        void poll();
      } catch (error) {
        if (!alive) return;
        if (roomProblem(error) !== 'notfound') return failed(error, true);
        // Codes are shared. Only two explicit misses mean the room is gone.
        try {
          await readOther(code, null);
          if (alive) void navigate(otherPath + code, { replace: true });
        } catch (otherError) {
          failed(otherError, true);
        }
      }
    }

    for (const event of STIRS) window.addEventListener(event, stir, { capture: true, passive: true });
    document.addEventListener('visibilitychange', turnedUp);
    void attempt();
    return () => {
      alive = false;
      for (const event of STIRS) window.removeEventListener(event, stir, { capture: true });
      document.removeEventListener('visibilitychange', turnedUp);
      clearTimeout(retry);
      clearInterval(interval);
    };
  }, [code, join, read, readOther, otherPath, accept, navigate, pace, revision]);

  function retry() {
    setProblem(null);
    setRevision((value) => value + 1);
  }

  // The exit dialog and Ready controls share the same pending action.
  async function act(request: () => Promise<RoomAction<T>>): Promise<boolean> {
    if (acting.current) return false;
    acting.current = true;
    setBusy(true);
    setNotice('');
    try {
      const result = await request();
      if (result.ok) {
        accept(result.room);
        return true;
      }
      if (result.room !== undefined) accept(result.room);
      setNotice(result.status !== 0 ? t('online.roomHasChangedPleaseTry') : t('online.couldNotConnectPleaseTry'));
      return false;
    } catch {
      setNotice(t('online.couldNotConnectPleaseTry'));
      return false;
    } finally {
      acting.current = false;
      setBusy(false);
    }
  }

  return { token, saved, problem, retry, act, busy, notice };
}
