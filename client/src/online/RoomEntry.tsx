// How a visitor gets into a room: the notice, the way to the server, and what to show instead of a room.
import { useState } from 'react';
import type { ComponentType } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isRoomCode } from '@gomoku/shared/room';
import { PlaySkeleton } from '../components/Skeleton.tsx';
import { useLang } from '../i18n/index.tsx';
import type { PacedRoom } from './pollPace.ts';
import type { RoomKind } from './roomKinds.ts';
import type { RoomSnapshot } from './roomSnapshot.ts';
import { loadToken } from './seat.ts';
import { useRoom } from './useRoom.ts';
import type { RoomConnection } from './useRoom.ts';

/** Both lobbies and shared links show the same notice before taking a seat. */
export function OnlineNotice() {
  const { t } = useLang();
  return (
    <p className="muted small">
      {t('online.onlineGamesRecordMovesTiming')}{' '}
      <Link className="inline-link" to="/manual#privacy">
        {t('online.details')}
      </Link>
    </p>
  );
}

/** What the page of a room gets as soon as the server has answered. */
export interface RoomProps<View> {
  code: string;
  room: RoomSnapshot<View>;
  /** the time of the latest tick or answer */
  now: number;
  connection: RoomConnection<View>;
}

interface EntryProps<View extends PacedRoom> {
  kind: RoomKind<View>;
  room: ComponentType<RoomProps<View>>;
}

/** The page of a room. A new visitor following a shared link sees the notice before the first join request. */
export function RoomEntry<View extends PacedRoom>(props: EntryProps<View>) {
  const code = (useParams().code ?? '').toUpperCase();
  return <Entrance key={code} code={code} {...props} />;
}

/** The notice, or the room for whoever has been in it. */
function Entrance<View extends PacedRoom>({ code, ...props }: EntryProps<View> & { code: string }) {
  const { t } = useLang();
  const [isIn, setIsIn] = useState(() => !!loadToken(code));
  if (isIn) return <JoinedRoom code={code} {...props} />;
  const isPossible = isRoomCode(code);
  return (
    <main className="page">
      <h1>{isPossible ? t('online.joinRoomCode', { code }) : t('online.invalidRoomCode')}</h1>
      {isPossible && <OnlineNotice />}
      <div className="hero-actions">
        {isPossible && (
          <button className="btn primary" onClick={() => setIsIn(true)}>
            {t('online.joinRoom')}
          </button>
        )}
        <Link className="btn" to="/play">
          {t('online.backToPlay')}
        </Link>
      </div>
    </main>
  );
}

/** The room itself as soon as the server has answered. */
function JoinedRoom<View extends PacedRoom>({ code, kind, room: Room }: EntryProps<View> & { code: string }) {
  const { room, now, connection } = useRoom(kind, code);
  const { problem } = connection;
  if (!room || problem === 'disabled' || problem === 'notfound') {
    return <RoomFallback code={code} back={kind.lobby} connection={connection} />;
  }
  return <Room {...{ code, room, now, connection }} />;
}

interface FallbackProps {
  code: string;
  /** the page to go back to */
  back: string;
  connection: Pick<RoomConnection<unknown>, 'problem' | 'retry'>;
}

/** Instead of a room that is not there, or not yet. */
function RoomFallback({ code, back, connection: { problem, retry } }: FallbackProps) {
  const { t } = useLang();
  if (problem === 'disabled') return <RoomsDisabled retry={retry} />;
  if (problem === 'notfound') {
    return (
      <main className="page">
        <h1>{t('common.roomNotFound')}</h1>
        <p className="muted intro">{t('common.thereIsNoRoomCode', { code })}</p>
        <Link to={back} className="btn primary">
          {t('common.backToCreateRoom')}
        </Link>
      </main>
    );
  }
  return (
    <PlaySkeleton
      message={problem === 'network' ? t('common.couldNotReachServerRetrying') : t('common.enteringRoom')}
    />
  );
}

/** The server has no rooms at the moment. */
function RoomsDisabled({ retry }: { retry: () => void }) {
  const { t } = useLang();
  return (
    <main className="page">
      <h1>{t('online.onlineRoomsAreUnavailable')}</h1>
      <div className="hero-actions">
        <button className="btn primary" onClick={retry}>
          {t('common.tryAgain')}
        </button>
        <Link className="btn" to="/play">
          {t('online.backToPlay')}
        </Link>
      </div>
    </main>
  );
}
