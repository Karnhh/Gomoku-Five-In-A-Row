// The online card for three to eight players.
import { MIN_PLAYERS } from '@gomoku/shared/multi';
import { useLang } from '../i18n/index.tsx';
import { CreateRoomButton, CreateRoomFailure } from './CreateRoom.tsx';
import { JoinRoom } from './JoinRoom.tsx';
import { createMulti } from './multiApi.ts';
import { OnlineNotice } from './RoomEntry.tsx';
import { useCreateRoom } from './useCreateRoom.ts';

/** Create a room for so many players on their own devices, or join one with its code. */
export default function MultiLobby({ players, minutes }: { players: number; minutes: number }) {
  const { t } = useLang();
  const { create, busy, failed } = useCreateRoom('/multi/', () => createMulti(players, minutes));

  return (
    <section className="card setup-card online-card">
      <h2>{t('multiplayer.separateDevicesOnline')}</h2>
      <p className="muted">
        {t('multiplayer.shareRoomCodeGameStarts', { players })}
        {players > MIN_PLAYERS ? t('multiplayer.hostCanStartEarlyWith', { players: MIN_PLAYERS }) : null}
      </p>
      <CreateRoomButton players={players} create={create} busy={busy} />
      <div className="card-extra">
        <CreateRoomFailure failed={failed} />
        <OnlineNotice />
        <JoinRoom path="/multi/" />
      </div>
    </section>
  );
}
