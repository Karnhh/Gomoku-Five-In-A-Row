import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MIN_PLAYERS } from '@gomoku/shared/multi';
import { isRoomCode } from '@gomoku/shared/room';
import { useLang } from '../i18n.tsx';
import { ApiError, roomProblem } from './roomTransport.ts';
import { saveToken, seatKey } from './seat.ts';
import { OnlineNotice } from './SeatControls.tsx';
import { createMulti } from './multiApi.ts';

/** Create a room for n players on their own devices, or join one with its code. */
export default function MultiLobby({ players, minutes }: { players: number; minutes: number }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<'network' | 'disabled' | 'other' | null>(null);

  async function create() {
    setBusy(true);
    setFailed(null);
    try {
      const r = await createMulti(players, minutes);
      saveToken(r.code, r.token);
      navigate(`/multi/${r.code}`);
    } catch (e) {
      setFailed(
        roomProblem(e) === 'disabled' ? 'disabled' : e instanceof ApiError && e.status === 0 ? 'network' : 'other',
      );
      setBusy(false);
    }
  }

  const clean = code.trim().toUpperCase();
  return (
    <section className="card setup-card online-card">
      <h2>{t('คนละเครื่อง (ออนไลน์)', 'Separate devices (online)')}</h2>
      <p className="muted">
        {t(
          `ส่งรหัสห้องให้เพื่อน เกมจะเริ่มเมื่อทั้ง ${players} คนกดพร้อมเล่น`,
          `Share the room code. The game starts when all ${players} players select Ready.`,
        )}
        {players > MIN_PLAYERS
          ? t(
              ` ถ้ามีอย่างน้อย ${MIN_PLAYERS} คนและทุกคนในห้องพร้อม เจ้าของห้องเริ่มก่อนได้`,
              ` The host can start early with at least ${MIN_PLAYERS} players if everyone in the room is ready.`,
            )
          : null}
      </p>
      <button className="btn primary big" onClick={create} disabled={busy}>
        {busy
          ? t('กำลังสร้าง…', 'Creating…')
          : t(`สร้างห้อง ${players} คน`, `Create ${players === 8 ? 'an' : 'a'} ${players}-player room`)}
      </button>
      <div className="card-extra">
        {failed && (
          <p className="notice small" role="alert">
            {failed === 'disabled'
              ? t('ปิดบริการห้องออนไลน์ชั่วคราว', 'Online rooms are unavailable.')
              : failed === 'network'
                ? t(
                    'ติดต่อ server ไม่ได้ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง',
                    'Could not reach the server. Check your connection and try again.',
                  )
                : t('สร้างห้องไม่ได้ ลองอีกครั้ง', "Couldn't create the room. Try again.")}
          </p>
        )}
        <OnlineNotice />
        <form
          className="join-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (isRoomCode(clean)) {
              seatKey(clean);
              navigate(`/multi/${clean}`);
            }
          }}
        >
          <label className="field">
            <span className="field-label">{t('หรือใส่รหัสห้องของเพื่อน', 'Or enter your friend’s room code')}</span>
            <input
              className="code-input mono"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 5))}
              placeholder="K7P2Q"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-label={t('รหัสห้อง', 'Room code')}
            />
          </label>
          <button className="btn" type="submit" disabled={!isRoomCode(clean)}>
            {t('เข้าห้อง', 'Join')}
          </button>
        </form>
      </div>
    </section>
  );
}
