import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../i18n.tsx';
import { roomProblem } from './roomTransport.ts';
import type { RoomAction } from './roomTransport.ts';
import { forgetToken, saveToken, seatKey } from './seat.ts';

type Join = (code: string, key: string) => Promise<{ token: string } | { spectator: true }>;
type Read<T> = (code: string, token: string | null) => Promise<T>;

/** The same retry, seat and expiry rules apply to both kinds of room. */
export function useRoomConnection<T>(
  code: string,
  join: Join,
  read: Read<T>,
  readOther: Read<unknown>,
  otherPath: string,
  accept: (room: T) => void,
) {
  const navigate = useNavigate();
  const { t } = useLang();
  const acting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [token, setToken] = useState(() => seatKey(code));
  const [saved, setSaved] = useState(true);
  const [problem, setProblem] = useState<ReturnType<typeof roomProblem> | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let interval: ReturnType<typeof setInterval> | undefined;
    let reading = false;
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
        interval = setInterval(poll, 1000);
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

    void attempt();
    return () => {
      alive = false;
      clearTimeout(retry);
      clearInterval(interval);
    };
  }, [code, join, read, readOther, otherPath, accept, navigate, revision]);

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
      setNotice(
        result.status !== 0
          ? t('สถานะห้องเปลี่ยนไปแล้ว ลองอีกครั้ง', 'The room has changed. Please try again.')
          : t('เชื่อมต่อไม่ได้ ลองอีกครั้ง', 'Could not connect. Please try again.'),
      );
      return false;
    } catch {
      setNotice(t('เชื่อมต่อไม่ได้ ลองอีกครั้ง', 'Could not connect. Please try again.'));
      return false;
    } finally {
      acting.current = false;
      setBusy(false);
    }
  }

  return { token, saved, problem, retry, act, busy, notice };
}
