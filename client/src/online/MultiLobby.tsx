import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MIN_PLAYERS } from '@gomoku/shared/multi';
import { useLang } from '../i18n/index.tsx';
import { ApiError, roomProblem } from './roomTransport.ts';
import { JoinRoom } from './JoinRoom.tsx';
import { saveToken } from './seat.ts';
import { OnlineNotice } from './SeatControls.tsx';
import { createMulti } from './multiApi.ts';

/** Create a room for n players on their own devices, or join one with its code. */
export default function MultiLobby({ players, minutes }: { players: number; minutes: number }) {
  const { t } = useLang();
  const navigate = useNavigate();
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
        <JoinRoom path="/multi/" />
      </div>
    </section>
  );
}
