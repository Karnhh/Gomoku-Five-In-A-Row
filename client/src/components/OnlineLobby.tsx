// The "online with a room code" card on the Play page, for two-player rooms.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isRoomCode } from '@gomoku/shared/room';
import type { First } from '@gomoku/shared/room';
import { ApiError, roomProblem, createRoom, saveToken, seatKey } from '../online/api.ts';
import { OnlineNotice } from '../online/SeatControls.tsx';
import { useLang } from '../i18n.tsx';

/** Create a room (choosing who moves first and the thinking time) or enter a friend's room code. */
export default function OnlineLobby() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [first, setFirst] = useState<First>('random');
  const [minutes, setMinutes] = useState(5);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  /** why creating a room failed; turned into words when shown, so it follows the language */
  const [failed, setFailed] = useState<'network' | 'disabled' | 'other' | null>(null);

  const firstOptions: [First, string][] = [
    ['me', t('ฉันเดินก่อน', 'Me')],
    ['opponent', t('เพื่อนเดินก่อน', 'My friend')],
    ['random', t('สุ่ม', 'Random')],
  ];

  async function create() {
    setBusy(true);
    setFailed(null);
    try {
      const r = await createRoom(first, minutes);
      saveToken(r.code, r.token);
      navigate(`/room/${r.code}`);
    } catch (e) {
      setFailed(
        roomProblem(e) === 'disabled' ? 'disabled' : e instanceof ApiError && e.status === 0 ? 'network' : 'other',
      );
      setBusy(false);
    }
  }

  const clean = code.trim().toUpperCase();
  return (
    <section className="card setup-card">
      <h2>{t('เล่นออนไลน์ด้วยรหัสห้อง', 'Online with a room code')}</h2>
      {/* folded like the pass-and-play card's settings, so the main button is on screen */}
      <details>
        <summary>
          {t('ตั้งค่าเกม', 'Game settings')} ·{' '}
          {minutes ? t('คนละ ' + minutes + ' นาที', minutes + ' min each') : t('ไม่จับเวลา', 'Untimed')}
        </summary>
        <div className="field">
          <span className="field-label">{t('ใครเดินก่อน (ถือหมากดำ)', 'Who moves first (plays black)')}</span>
          <div className="seg" role="group" aria-label={t('ใครเดินก่อน', 'Who moves first')}>
            {firstOptions.map(([v, label]) => (
              <button
                key={v}
                aria-pressed={first === v}
                className={first === v ? 'on' : ''}
                onClick={() => setFirst(v)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field-label">{t('เวลาคิดรวมของแต่ละคน', 'Total thinking time per player')}</span>
          <div className="seg" role="group" aria-label={t('เวลาคิดต่อคน', 'Time per player')}>
            {[0, 3, 5, 10].map((m) => (
              <button
                key={m}
                aria-pressed={minutes === m}
                className={minutes === m ? 'on' : ''}
                onClick={() => setMinutes(m)}
              >
                {m === 0 ? t('ไม่จับเวลา', 'No clock') : t(`${m} นาที`, `${m} min`)}
              </button>
            ))}
          </div>
        </div>
      </details>
      <button className="btn primary big" onClick={create} disabled={busy}>
        {busy ? t('กำลังสร้าง…', 'Creating…') : t('สร้างห้อง', 'Create room')}
      </button>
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
            navigate(`/room/${clean}`);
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
    </section>
  );
}
