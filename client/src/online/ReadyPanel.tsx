import { useState } from 'react';
import { useLang } from '../i18n.tsx';

/** A check is distinct from the presence dot, even on the compact player cards. */
export function ReadyMark({ ready }: { ready: boolean }) {
  const { t } = useLang();
  const label = ready ? t('พร้อมแล้ว', 'Ready') : t('ยังไม่พร้อม', 'Not ready');
  return (
    <span className={`ready-mark${ready ? ' confirmed' : ''}`} role="img" aria-label={label} title={label}>
      {ready ? '✓' : null}
    </span>
  );
}

type ReadyPanelProps = {
  open: boolean;
  ready: readonly number[];
  you: number | null;
  players: number;
  joined: number;
  timed?: boolean;
  nextFirst?: number;
  waitingForHost?: boolean;
  onChange: (ready: boolean) => Promise<void>;
  onStartEarly?: () => Promise<void>;
};

/** Display only confirmations received from the server. Spectators see the same count. */
export function ReadyPanel({
  open,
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
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const confirmed = you !== null && ready.includes(you);
  const total = `${ready.length}/${players}`;
  const count = t(confirmed ? `ยืนยันแล้ว ${total} คน` : `พร้อมแล้ว ${total} คน`, `${total} players ready`);
  let hint: string;
  if (onStartEarly) hint = t('เริ่มตอนนี้หรือรอเพื่อนเพิ่มก็ได้', 'Start now or wait for more players.');
  else if (waitingForHost)
    hint = t('รอเจ้าของห้องเริ่มเกมหรือรอเพื่อนเพิ่ม', 'Waiting for the host to start or more players to join.');
  else if (confirmed && ready.length === joined && joined < players)
    hint = t(
      'กำลังรอเพื่อนเข้าห้อง',
      players === 2 ? 'Waiting for your friend to join.' : 'Waiting for more players to join.',
    );
  else if (confirmed)
    hint =
      players === 2
        ? t('กำลังรอเพื่อน', 'Waiting for your friend.')
        : t('กำลังรอผู้เล่นคนอื่น', 'Waiting for the other players.');
  else if (nextFirst) hint = t(`เกมถัดไปผู้เล่น ${nextFirst} เดินก่อน`, `Player ${nextFirst} goes first next game.`);
  else if (timed) hint = t('เริ่มเกมและจับเวลาเมื่อทั้งคู่พร้อม', 'The game and timer start when both players are ready.');
  else hint = t('เกมจะเริ่มเมื่อทุกคนพร้อม', 'The game starts when everyone is ready.');

  async function submit(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ready-panel" hidden={!open} aria-hidden={!open}>
      <div className="ready-message" role="status" aria-atomic="true">
        {confirmed && (
          <strong className="ready-confirmation">
            <span aria-hidden="true">✓</span> {t('คุณพร้อมแล้ว', 'You’re ready')}
          </strong>
        )}
        {confirmed ? <span className="small">{count}</span> : <strong>{count}</strong>}
        <span className="muted small">{hint}</span>
      </div>
      {you !== null && (
        <>
          {onStartEarly && (
            <button className="btn primary" disabled={busy || !open} onClick={() => submit(onStartEarly)}>
              {t(`เริ่มเกมกับ ${ready.length} คน`, `Start with ${ready.length} players`)}
            </button>
          )}
          <button
            className={confirmed ? 'btn' : 'btn primary'}
            disabled={busy || !open}
            onClick={() => submit(() => onChange(!confirmed))}
          >
            {confirmed
              ? t('ยกเลิก', 'Cancel')
              : nextFirst
                ? t('พร้อมเล่นเกมถัดไป', 'Ready for next game')
                : t('พร้อมเล่น', 'Ready')}
          </button>
        </>
      )}
    </div>
  );
}
