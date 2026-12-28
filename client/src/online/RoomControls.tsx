// What the pages of both kinds of room show around the game.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SECOND_MS } from '@gomoku/shared/time';
import { Check } from '../components/Check.tsx';
import { PlaySkeleton } from '../components/Skeleton.tsx';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import type { RoomPath } from './roomKinds.ts';
import { RoomsDisabled } from './SeatControls.tsx';
import type { RoomConnection } from './useRoom.ts';

interface FallbackProps {
  code: string;
  /** the page to go back to */
  back: string;
  connection: Pick<RoomConnection<unknown>, 'problem' | 'retry'>;
}

/** Instead of a room that is not there, or not yet. */
export function RoomFallback({ code, back, connection: { problem, retry } }: FallbackProps) {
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

/** How long the button says that the link was copied. */
const COPIED_MS = 1.5 * SECOND_MS;

interface HeaderProps {
  code: string;
  path: RoomPath;
  saved: boolean;
  isWatching: boolean;
  spectators: number;
}

export function RoomHeader({ code, path, saved, isWatching, spectators }: HeaderProps) {
  const { t } = useLang();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'showLink'>('idle');
  const link = location.origin + path + code;

  useEffect(() => {
    if (copyState !== 'copied') return;
    const timer = setTimeout(() => setCopyState('idle'), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copyState]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopyState('copied');
    } catch {
      setCopyState('showLink');
    }
  }

  const inWords = () => {
    if (path === '/multi/') return t('multiplayer.watching', { spectators });
    if (isWatching) return t('online.watchingIncludingYou', { spectators });
    return t('online.spectatorIsSpectatorsAreWatching', { spectators });
  };

  return (
    <>
      <div className="room-head">
        <span className="muted small">{t('common.roomCode')}</span>
        <b className="room-code mono">{code}</b>
        <button className="btn sm" onClick={() => void copy()}>
          {copyState === 'copied' ? t('common.copied') : t('common.copyLink')}
        </button>
        {isWatching && <span className="pill">{t('common.watching')}</span>}
      </div>
      {copyState === 'showLink' && <div className="mono small link-text">{link}</div>}
      {!saved && !isWatching && (
        <p className="notice small" role="status">
          {t('common.yourBrowserCouldNotSave')}
        </p>
      )}
      {spectators > 0 && (
        <p className="spectators small">
          <i className="eye" aria-hidden="true" />
          {inWords()}
        </p>
      )}
    </>
  );
}

/** A player's name in a room, with a dot that tells whether they are there. */
export function PresentName({ online, children }: { online: boolean; children: ReactNode }) {
  const { t } = useLang();
  return (
    <>
      {children} <i className={cx('dot', online && 'on')} title={online ? t('common.online') : t('common.offline')} />
    </>
  );
}

export function RoomNotices({
  connection: { notice, problem },
}: {
  connection: Pick<RoomConnection<unknown>, 'notice' | 'problem'>;
}) {
  const { t } = useLang();
  return (
    <>
      {notice && (
        <p className="notice small" role="alert">
          {notice}
        </p>
      )}
      {problem === 'network' && <p className="notice small">{t('common.connectionProblemRetrying')}</p>}
    </>
  );
}

export function MoveConfirmation({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  const { t } = useLang();
  return (
    <Check className="small" checked={checked} onChange={onChange}>
      {t('common.tapTwiceToConfirmMove')}
    </Check>
  );
}
