import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MIN_PLAYERS } from '@gomoku/shared/multi';
import { isRoomCode } from '@gomoku/shared/room';
import { useLang } from '../i18n/index.tsx';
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
      <h2>{t('multiplayer.separateDevicesOnline')}</h2>
      <p className="muted">
        {t('multiplayer.shareRoomCodeGameStarts', { players })}
        {players > MIN_PLAYERS ? t('multiplayer.hostCanStartEarlyWith', { players: MIN_PLAYERS }) : null}
      </p>
      <button className="btn primary big" onClick={create} disabled={busy}>
        {busy ? t('common.creating') : t('multiplayer.createPlayerPlayerRoom', { players })}
      </button>
      <div className="card-extra">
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
              navigate(`/multi/${clean}`);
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
      </div>
    </section>
  );
}
