import { useState } from 'react';
import { useLang } from '../i18n.tsx';

/** A check is distinct from the presence dot, even on the compact player cards. */
export function ReadyMark({ ready }: { ready: boolean }) {
  const { t } = useLang();
  const label = ready ? t('พร้อมแล้ว', 'Ready') : t('ยังไม่พร้อม', 'Not ready');
  return (
    <span className={`ready-mark${ready ? ' confirmed' : ''}`} role="img" aria-label={label} title={label}>
      {ready ? '✓' : '…'}
    </span>
  );
}

type ReadyPanelProps = {
  ready: readonly number[];
  you: number | null;
  players: number;
  timed?: boolean;
  nextFirst?: number;
  onChange: (ready: boolean) => Promise<void>;
  onStartEarly?: () => Promise<void>;
};

/** Display only confirmations received from the server. Spectators see the same count. */
export function ReadyPanel({ ready, you, players, timed, nextFirst, onChange, onStartEarly }: ReadyPanelProps) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const confirmed = you !== null && ready.includes(you);
  let hint = t(
    `เกมจะเริ่มอัตโนมัติเมื่อพร้อมครบ ${players} คน`,
    `Play starts automatically when all ${players} players are ready.`,
  );
  if (timed) hint = t('เกมและนาฬิกาจะเริ่มเมื่อทั้งคู่พร้อม', 'The game and clock start when both players are ready.');
  if (onStartEarly) hint = t('เริ่มตอนนี้หรือรอเพื่อนเพิ่มก็ได้', 'Start now or wait for more players.');
  if (nextFirst) hint = t(`เกมถัดไปผู้เล่น ${nextFirst} เดินก่อน`, `Player ${nextFirst} goes first next game.`);

  async function submit(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ready-panel">
      <strong role="status">
        {t(`พร้อมแล้ว ${ready.length} จาก ${players} คน`, `${ready.length} of ${players} ready`)}
      </strong>
      <span className="muted small">{hint}</span>
      {you !== null && (
        <>
          {onStartEarly && (
            <button className="btn primary" disabled={busy} onClick={() => submit(onStartEarly)}>
              {t(`เริ่มเกมกับ ${ready.length} คน`, `Start with ${ready.length} players`)}
            </button>
          )}
          <button
            className={confirmed ? 'btn' : 'btn primary'}
            disabled={busy}
            onClick={() => submit(() => onChange(!confirmed))}
          >
            {confirmed
              ? t('ยกเลิกความพร้อม', 'Not ready')
              : nextFirst
                ? t('พร้อมเล่นเกมถัดไป', 'Ready for next game')
                : t('พร้อมเล่น', 'Ready')}
          </button>
        </>
      )}
    </div>
  );
}
