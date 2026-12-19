import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isRoomCode } from '@gomoku/shared/room';
import Modal from '../components/Modal.tsx';
import { useLang } from '../i18n.tsx';
import { forgetToken, loadToken } from './seat.ts';

/** Both lobbies and shared links show the same notice before taking a seat. */
export function OnlineNotice() {
  const { t } = useLang();
  return (
    <p className="muted small">
      {t(
        'เกมออนไลน์บันทึกตาเดิน เวลา และการใช้คำแนะนำเพื่อวิเคราะห์การเล่น เบราว์เซอร์จะพยายามจำที่นั่งของคุณ',
        'Online games record moves, timing and use of suggestions for analysis. Your browser tries to save your seat.',
      )}{' '}
      <Link className="inline-link" to="/manual#privacy">
        {t('รายละเอียด', 'Details')}
      </Link>
    </p>
  );
}

/** A new visitor following a shared link should see the notice before the first join request. */
export function RoomEntry({ code, children }: { code: string; children: ReactNode }) {
  const { t } = useLang();
  const [enter, setEnter] = useState(() => !!loadToken(code));
  if (enter) return children;
  return (
    <main className="page">
      {isRoomCode(code) ? (
        <>
          <h1>{t(`เข้าห้อง ${code}`, `Join room ${code}`)}</h1>
          <OnlineNotice />
          <button className="btn primary" onClick={() => setEnter(true)}>
            {t('เข้าห้อง', 'Join room')}
          </button>
        </>
      ) : (
        <h1>{t('รหัสห้องไม่ถูกต้อง', 'Invalid room code')}</h1>
      )}
      <Link className="btn" to="/play">
        {t('กลับไปหน้าเล่น', 'Back to play')}
      </Link>
    </main>
  );
}

export function RoomsDisabled({ retry }: { retry: () => void }) {
  const { t } = useLang();
  return (
    <main className="page">
      <h1>{t('ปิดบริการห้องออนไลน์ชั่วคราว', 'Online rooms are unavailable')}</h1>
      <button className="btn primary" onClick={retry}>
        {t('ลองอีกครั้ง', 'Try again')}
      </button>
      <Link className="btn" to="/play">
        {t('กลับไปหน้าเล่น', 'Back to play')}
      </Link>
    </main>
  );
}

/** Leaving the page never resigns or withdraws a player from a game. */
export function RoomFooter({
  code,
  token,
  saved,
  back,
  timed = false,
  children,
}: {
  code: string;
  token: string | null;
  saved: boolean;
  back: string;
  timed?: boolean;
  children: ReactNode;
}) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [choice, setChoice] = useState<'stay' | 'leave' | 'forget'>('stay');
  const remove = choice === 'forget';
  const cancel = () => setChoice('stay');
  const label = t('ออกจากห้อง', 'Leave room');
  const title = t(`ออกจากห้อง ${code} ไหม?`, `Leave room ${code}?`);

  function leave() {
    if (remove && token && !forgetToken(code, token)) {
      window.alert(
        t(
          'ยืนยันไม่ได้ว่าลบข้อมูลแล้ว หากใช้เครื่องร่วมกัน โปรดล้างข้อมูลเว็บไซต์นี้ในเบราว์เซอร์',
          'Could not verify that your saved access was removed. On a shared device, clear this site’s data in your browser.',
        ),
      );
    }
    navigate(back, { replace: true });
  }

  return (
    <div className="room-footer">
      <span className="muted small">{children}</span>
      {token === null ? (
        <Link className="btn sm" to={back} replace>
          {label}
        </Link>
      ) : (
        <button className="btn sm" onClick={() => setChoice('leave')}>
          {label}
        </button>
      )}
      {token !== null && choice !== 'stay' && (
        <Modal className="exit-dialog" label={title} description="room-exit-message" onCancel={cancel}>
          <h2>{title}</h2>
          <p id="room-exit-message" aria-live="polite">
            {remove
              ? t(
                  'รหัสห้องอย่างเดียวใช้กลับมาเล่นต่อไม่ได้ ปิดแท็บอื่นที่เปิดห้องนี้ไว้ด้วย',
                  'The room code alone won’t get your seat back. Close any other tabs with this room open, too.',
                )
              : saved
                ? t(
                    'กลับเข้าเล่นได้ด้วยรหัสห้องเดิมในเบราว์เซอร์นี้',
                    'Use this room code in the same browser to return to your seat.',
                  )
                : t(
                    'เบราว์เซอร์บันทึกข้อมูลไม่ได้ หากปิดหรือโหลดแท็บนี้ใหม่ คุณอาจกลับมาเล่นต่อไม่ได้',
                    'Your browser couldn’t save your seat. Closing or reloading this tab may lose it.',
                  )}
            {timed && t(' นาฬิกาเกมยังเดินต่อ', ' The game clock keeps running.')}
          </p>
          <label className="check">
            <input
              type="checkbox"
              checked={remove}
              onChange={(event) => setChoice(event.target.checked ? 'forget' : 'leave')}
            />
            <span>{t('ลบสิทธิ์กลับเข้าเล่นบนเครื่องนี้', 'Remove my saved access on this device')}</span>
          </label>
          <div className="exit-actions">
            <button className="btn" onClick={cancel}>
              {t('ยกเลิก', 'Cancel')}
            </button>
            <button className="btn primary" onClick={leave}>
              {remove ? t('ลบสิทธิ์และออก', 'Remove and leave') : label}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
