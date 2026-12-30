// The "online with a room code" card on the Play page, for two-player rooms.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { USUAL_MINUTES } from '@gomoku/shared/room';
import type { First } from '@gomoku/shared/room';
import { createRoom } from '../online/api.ts';
import { CreateRoomButton, CreateRoomFailure } from '../online/CreateRoom.tsx';
import { JoinRoom } from '../online/JoinRoom.tsx';
import { OnlineNotice } from '../online/RoomEntry.tsx';
import { useCreateRoom } from '../online/useCreateRoom.ts';
import { useLang } from '../i18n/index.tsx';
import { ChoiceField, MinutesField } from './ChoiceField.tsx';
import { GameSettings } from './GameSettings.tsx';

/** Create a room (choosing who moves first and the thinking time) or enter a friend's room code. */
export default function OnlineLobby() {
  const { t } = useLang();
  const [first, setFirst] = useState<First>('random');
  const [minutes, setMinutes] = useState<number>(USUAL_MINUTES);
  const { create, busy, failed } = useCreateRoom('/room/', () => createRoom(first, minutes));

  return (
    <section className="card setup-card">
      <h2>{t('online.onlineWithRoomCode')}</h2>
      {/* folded like the pass-and-play card's settings, so the main button is on screen */}
      <GameSettings minutes={minutes}>
        <ChoiceField
          label={t('common.whoMovesFirstPlaysBlack')}
          options={[
            ['me', t('online.iGoFirst')],
            ['opponent', t('online.myFriend')],
            ['random', t('common.random')],
          ]}
          value={first}
          onChange={setFirst}
        />
        <MinutesField minutes={minutes} onChange={setMinutes} />
      </GameSettings>
      <CreateRoomButton players={2} create={create} busy={busy} />
      <CreateRoomFailure failed={failed} />
      <Link className="btn" to="/multi?online=1">
        {t('online.createRoomFor38Players')}
      </Link>
      <OnlineNotice />

      <JoinRoom path="/room/" />
    </section>
  );
}
