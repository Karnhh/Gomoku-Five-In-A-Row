import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlaySkeleton } from '../components/Skeleton.tsx';
import { useLang } from '../i18n/index.tsx';
import type { RoomProblem } from './roomTransport.ts';
import { RoomsDisabled } from './SeatControls.tsx';

interface FallbackProps {
  code: string;
  back: string;
  problem: RoomProblem | null;
  retry: () => void;
}

export function RoomFallback({ code, back, problem, retry }: FallbackProps) {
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

interface HeaderProps {
  code: string;
  path: '/room/' | '/multi/';
  saved: boolean;
  watching: boolean;
  spectators: number;
}

export function RoomHeader({ code, path, saved, watching, spectators }: HeaderProps) {
  const { t } = useLang();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'showLink'>('idle');
  const link = location.origin + path + code;

  useEffect(() => {
    if (copyState !== 'copied') return;
    const timer = setTimeout(() => setCopyState('idle'), 1500);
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

  return (
    <>
      <div className="room-head">
        <span className="muted small">{t('common.roomCode')}</span>
        <b className="room-code mono">{code}</b>
        <button className="btn sm" onClick={copy}>
          {copyState === 'copied' ? t('common.copied') : t('common.copyLink')}
        </button>
        {watching && <span className="pill">{t('common.watching')}</span>}
      </div>
      {copyState === 'showLink' && <div className="mono small link-text">{link}</div>}
      {!saved && !watching && (
        <p className="notice small" role="status">
          {t('common.yourBrowserCouldNotSave')}
        </p>
      )}
      {spectators > 0 && (
        <p className="spectators small">
          <i className="eye" aria-hidden="true" />
          {path === '/multi/'
            ? t('multiplayer.watching', { spectators })
            : watching
              ? t('online.watchingIncludingYou', { spectators })
              : t('online.spectatorIsSpectatorsAreWatching', { spectators })}
        </p>
      )}
    </>
  );
}

export function RoomNotices({ notice, problem }: { notice: string; problem: RoomProblem | null }) {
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
    <label className="check small">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{t('common.tapTwiceToConfirmMove')}</span>
    </label>
  );
}
