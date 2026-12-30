// What the pages of both kinds of room show around the game.
import type { ReactNode } from 'react';
import { Check } from '../components/Check.tsx';
import { useCopy } from '../components/useCopy.ts';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import type { RoomPath } from './roomKinds.ts';
import type { RoomConnection } from './useRoom.ts';

interface HeaderProps {
  code: string;
  path: RoomPath;
  room: { you: number | null; spectators: number };
  connection: Pick<RoomConnection<unknown>, 'saved'>;
}

/** The code of the room with a button that copies its link, and who is watching. */
export function RoomHeader({ code, path, room: { you, spectators }, connection: { saved } }: HeaderProps) {
  const { t } = useLang();
  const isWatching = you === null;
  const { copy, isCopied, isBlocked } = useCopy();
  const link = location.origin + path + code;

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
        <button className="btn sm" onClick={() => void copy(link)}>
          {isCopied ? t('common.copied') : t('common.copyLink')}
        </button>
        {isWatching && <span className="pill">{t('common.watching')}</span>}
      </div>
      {isBlocked && <div className="mono small link-text">{link}</div>}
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

/** Why an action failed, and whether the server is out of reach. */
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

/** The setting for placing a stone with two taps. */
export function MoveConfirmation({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  const { t } = useLang();
  return (
    <Check className="small" checked={checked} onChange={onChange}>
      {t('common.tapTwiceToConfirmMove')}
    </Check>
  );
}
