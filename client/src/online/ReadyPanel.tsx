// Confirming the next game, in both kinds of room.
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';

/** A check is distinct from the presence dot, even on the compact player cards. */
export function ReadyMark({ ready }: { ready: boolean }) {
  const { t } = useLang();
  const label = ready ? t('online.playerIsReady') : t('online.notReady');
  return (
    <span className={cx('ready-mark', ready && 'confirmed')} role="img" aria-label={label} title={label}>
      {ready ? '✓' : null}
    </span>
  );
}

interface ReadyPanelProps {
  isOpen: boolean;
  busy: boolean;
  /** who has confirmed */
  ready: readonly number[];
  you: number | null;
  players: number;
  joined: number;
  /** the clocks start with the game */
  isTimed?: boolean;
  /** who moves first in the next game; missing before the first one */
  nextFirst?: number;
  /** only the player who created the room may start before every seat is taken */
  isWaitingForHost?: boolean;
  onChange: (ready: boolean) => void;
  onStartEarly?: () => void;
}

/** What the player can do or has to wait for. */
function useReadyHint({ ready, players, joined, ...panel }: ReadyPanelProps, confirmed: boolean): string {
  const { t } = useLang();
  if (panel.onStartEarly) return t('online.startNowOrWaitFor');
  if (panel.isWaitingForHost) return t('online.waitingForHostToStart');
  if (confirmed) {
    if (ready.length === joined && joined < players) return t('online.waitingForYourFriendTo', { players });
    return players === 2 ? t('online.waitingForYourFriend') : t('online.waitingForOtherPlayers');
  }
  if (panel.nextFirst) return t('online.playerGoesFirstNextGame', { player: panel.nextFirst });
  return panel.isTimed ? t('online.gameAndTimerStartWhen') : t('online.gameStartsWhenEveryoneIs');
}

/** Display only confirmations received from the server. Spectators see the same count. */
export function ReadyPanel(panel: ReadyPanelProps) {
  const { isOpen, busy, ready, you, players, nextFirst, onChange, onStartEarly } = panel;
  const { t, num } = useLang();
  const confirmed = you !== null && ready.includes(you);
  const hint = useReadyHint(panel, confirmed);
  const total = `${num(ready.length)}/${num(players)}`;
  const count = t(confirmed ? 'online.playersReadyWithYou' : 'online.playersReady', { ready: total });
  const confirm = nextFirst ? t('online.readyForNextGame') : t('online.readyButton');

  return (
    <div className="ready-panel" hidden={!isOpen} aria-hidden={!isOpen}>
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
            <button className="btn primary" disabled={busy || !isOpen} onClick={onStartEarly}>
              {t('online.startWithPlayers', { players: ready.length })}
            </button>
          )}
          {/* While busy it only looks disabled (the room ignores a second request): Chrome takes the
              focus away from a button that is really disabled, and the keyboard loses its place. */}
          <button
            className={cx('btn', !confirmed && 'primary')}
            disabled={!isOpen}
            aria-disabled={busy}
            onClick={() => onChange(!confirmed)}
          >
            {confirmed ? t('common.cancel') : confirm}
          </button>
        </>
      )}
    </div>
  );
}
