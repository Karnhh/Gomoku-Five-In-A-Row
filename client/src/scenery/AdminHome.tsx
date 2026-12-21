import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLang } from '../i18n.tsx';
import Home from '../pages/Home.tsx';
import { festivals, readPreview, seasons } from './calendar.ts';
import { useSceneLabels } from './labels.ts';
import './admin.css';

/** Visual preview only. Never write to shared preferences or server state. */
export default function AdminHome() {
  const { t } = useLang();
  const { names, festivalNames } = useSceneLabels();
  const [params, setParams] = useSearchParams();
  const preview = readPreview(params);
  const current = preview && ('season' in preview ? preview.season : preview.festival);
  const dialog = useRef<HTMLDialogElement>(null);
  function choose(next: Record<string, string>) {
    setParams(next, { replace: true });
    dialog.current?.close();
  }
  return (
    <Home preview={preview}>
      <button
        type="button"
        className="btn sm scene-tools"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {t('เครื่องมือผู้ดูแล', 'Admin Tools')}
        {preview && <span> · {'season' in preview ? names[preview.season] : festivalNames[preview.festival]}</span>}
      </button>
      <dialog className="exit-dialog scene-dialog" ref={dialog} aria-labelledby="tools-title">
        <div className="theme-head">
          <h2 id="tools-title">{t('เครื่องมือผู้ดูแล', 'Admin Tools')}</h2>
          <button
            type="button"
            className="btn sm"
            aria-label={t('ปิด', 'Close')}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <p>
          {t('ลองเปลี่ยนฉากในหน้านี้ได้โดยไม่กระทบผู้เล่นคนอื่น', 'Preview a scene on this page without affecting other players.')}
        </p>
        <fieldset>
          <legend>{t('ฤดู', 'Season')}</legend>
          {seasons.map((season) => (
            <button
              className="btn sm"
              key={season}
              aria-pressed={current === season}
              onClick={() => choose({ season })}
            >
              {names[season]}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>{t('เทศกาล', 'Festival')}</legend>
          {festivals.map((festival) => (
            <button
              className="btn sm"
              key={festival}
              aria-pressed={current === festival}
              onClick={() => choose({ festival })}
            >
              {festivalNames[festival]}
            </button>
          ))}
        </fieldset>
        <div className="confirm-actions">
          <button className="btn sm" disabled={!current} onClick={() => choose({})}>
            {t('ล้างตัวอย่าง', 'Reset preview')}
          </button>
          <Link className="btn primary sm" to="/">
            {t('กลับหน้าแรก', 'Exit preview')}
          </Link>
        </div>
      </dialog>
    </Home>
  );
}
