// The "online with a room code" card on the Play page, for two-player rooms.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isRoomCode } from '@gomoku/shared/room';
import type { First } from '@gomoku/shared/room';
import { createRoom } from '../online/api.ts';
import { ApiError, roomProblem } from '../online/roomTransport.ts';
import { saveToken, seatKey } from '../online/seat.ts';
import { OnlineNotice } from '../online/SeatControls.tsx';
import { useLang } from '../i18n/index.tsx';
import { GameSettings } from './GameSettings.tsx';
import { SlidingChoices } from './SlidingChoices.tsx';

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
    ['me', t('online.iGoFirst')],
    ['opponent', t('online.myFriend')],
    ['random', t('common.random')],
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
      <h2>{t('online.onlineWithRoomCode')}</h2>
      {/* folded like the pass-and-play card's settings, so the main button is on screen */}
      <GameSettings minutes={minutes}>
        <div className="field">
          <span className="field-label">{t('common.whoMovesFirstPlaysBlack')}</span>
          <SlidingChoices role="group" aria-label={t('common.whoMovesFirst')}>
            {firstOptions.map(([v, label]) => (
              <button key={v} aria-pressed={first === v} onClick={() => setFirst(v)}>
                {label}
              </button>
            ))}
          </SlidingChoices>
        </div>
        <div className="field">
          <span className="field-label">{t('common.totalThinkingTimePerPlayer')}</span>
          <SlidingChoices role="group" aria-label={t('online.timePerPlayer')}>
            {[0, 3, 5, 10].map((m) => (
              <button key={m} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
                {m === 0 ? t('common.noClock') : t('common.min', { minutes: m })}
              </button>
            ))}
          </SlidingChoices>
        </div>
      </GameSettings>
      <button className="btn primary big" onClick={create} disabled={busy}>
        {busy ? t('common.creating') : t('online.createRoom')}
      </button>
      {failed && (
        <p className="notice small" role="alert">
          {failed === 'disabled'
            ? t('common.onlineRoomsAreUnavailable')
            : failed === 'network'
              ? t('common.couldNotReachServerCheck')
              : t('common.couldntCreateRoomTryAgain')}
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
          <span className="field-label">{t('common.orEnterYourFriendsRoom')}</span>
          <input
            className="code-input mono"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 5))}
            placeholder="K7P2Q"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-label={t('common.roomCode')}
          />
        </label>
        <button className="btn" type="submit" disabled={!isRoomCode(clean)}>
          {t('common.join')}
        </button>
      </form>
    </section>
  );
}
