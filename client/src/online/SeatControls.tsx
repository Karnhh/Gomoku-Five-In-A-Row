import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isRoomCode } from '@gomoku/shared/room';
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

/** Forgetting the key on this browser cannot revoke access in another tab. */
export function ForgetSeat({ code, token, back }: { code: string; token: string; back: string }) {
  const { t } = useLang();
  const navigate = useNavigate();
  function forget() {
    if (
      !window.confirm(
        t(
          'ลืมที่นั่งบนเครื่องนี้และออกจากห้องไหม? คุณจะกลับมานั่งที่เดิมไม่ได้ โปรดปิดแท็บอื่นที่เปิดห้องนี้ไว้ด้วย',
          'Forget this seat and leave the room? You won’t be able to reclaim it. Close any other tabs with this room too.',
        ),
      )
    )
      return;
    if (!forgetToken(code, token)) {
      window.alert(
        t(
          'ตรวจสอบการลบที่นั่งไม่ได้ หากใช้เครื่องร่วมกัน โปรดล้างข้อมูลเว็บไซต์ในเบราว์เซอร์',
          'Could not verify removal of the saved seat. On a shared device, clear this site’s data in your browser.',
        ),
      );
    }
    navigate(back, { replace: true });
  }
  return (
    <button className="btn sm" onClick={forget}>
      {t('ลืมที่นั่ง', 'Forget seat')}
    </button>
  );
}
