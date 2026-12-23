import { useLang } from '../i18n/index.tsx';

/** A check is distinct from the presence dot, even on the compact player cards. */
export function ReadyMark({ ready }: { ready: boolean }) {
  const { t } = useLang();
  const label = ready ? t('online.playerIsReady') : t('online.notReady');
  return (
    <span className={`ready-mark${ready ? ' confirmed' : ''}`} role="img" aria-label={label} title={label}>
      {ready ? '✓' : null}
    </span>
  );
}

type ReadyPanelProps = {
  open: boolean;
  busy: boolean;
  ready: readonly number[];
  you: number | null;
  players: number;
  joined: number;
  timed?: boolean;
  nextFirst?: number;
  waitingForHost?: boolean;
  onChange: (ready: boolean) => void;
  onStartEarly?: () => void;
};

/** Display only confirmations received from the server. Spectators see the same count. */
export function ReadyPanel({
  open,
  busy,
  ready,
  you,
  players,
  joined,
  timed,
  nextFirst,
  waitingForHost,
  onChange,
  onStartEarly,
}: ReadyPanelProps) {
  const { t, num } = useLang();
  const confirmed = you !== null && ready.includes(you);
  const total = `${num(ready.length)}/${num(players)}`;
  const count = t(confirmed ? 'online.playersReadyWithYou' : 'online.playersReady', { ready: total });
  let hint: string;
  if (onStartEarly) hint = t('online.startNowOrWaitFor');
  else if (waitingForHost) hint = t('online.waitingForHostToStart');
  else if (confirmed && ready.length === joined && joined < players)
    hint = t('online.waitingForYourFriendTo', { players });
  else if (confirmed) hint = players === 2 ? t('online.waitingForYourFriend') : t('online.waitingForOtherPlayers');
  else if (nextFirst) hint = t('online.playerGoesFirstNextGame', { player: nextFirst });
  else if (timed) hint = t('online.gameAndTimerStartWhen');
  else hint = t('online.gameStartsWhenEveryoneIs');

  return (
    <div className="ready-panel" hidden={!open} aria-hidden={!open}>
      <div className="ready-message" role="status" aria-atomic="true">
        {confirmed && (
          <strong className="ready-confirmation">
            <span aria-hidden="true">✓</span> {t('online.youreReady')}
          </strong>
        )}
        {confirmed ? <span className="small">{count}</span> : <strong>{count}</strong>}
        <span className="muted small">{hint}</span>
      </div>
      {you !== null && (
        <>
          {onStartEarly && (
            <button className="btn primary" disabled={busy || !open} onClick={onStartEarly}>
              {t('online.startWithPlayers', { players: ready.length })}
            </button>
          )}
          {/* While busy it only looks disabled (the room ignores a second request): Chrome takes the
              focus away from a button that is really disabled, and the keyboard loses its place. */}
          <button
            className={confirmed ? 'btn' : 'btn primary'}
            disabled={!open}
            aria-disabled={busy}
            onClick={() => onChange(!confirmed)}
          >
            {confirmed ? t('common.cancel') : nextFirst ? t('online.readyForNextGame') : t('online.readyButton')}
          </button>
        </>
      )}
    </div>
  );
}
