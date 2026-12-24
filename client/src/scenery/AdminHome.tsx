import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLang } from '../i18n/index.tsx';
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
        {t('appearance.adminTools')}
        {preview && <span> · {'season' in preview ? names[preview.season] : festivalNames[preview.festival]}</span>}
      </button>
      <dialog className="exit-dialog scene-dialog" ref={dialog} aria-labelledby="tools-title">
        <div className="theme-head">
          <h2 id="tools-title">{t('appearance.adminTools')}</h2>
          <button
            type="button"
            className="btn sm"
            aria-label={t('appearance.close')}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <p>{t('appearance.previewSceneOnThisPage')}</p>
        <fieldset>
          <legend>{t('appearance.season')}</legend>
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
          <legend>{t('appearance.festival')}</legend>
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
            {t('appearance.resetPreview')}
          </button>
          <Link className="btn primary sm" to="/">
            {t('appearance.exitPreview')}
          </Link>
        </div>
      </dialog>
    </Home>
  );
}
