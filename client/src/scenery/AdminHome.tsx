// The scenery inspector (/admin), which the real site does not have.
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
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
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
        <SceneTools
          current={preview && ('season' in preview ? preview.season : preview.festival)}
          onChoose={(next) => {
            setParams(next, { replace: true });
            close();
          }}
          onClose={close}
        />
      </dialog>
    </Home>
  );
}

interface ToolsProps {
  current: string | undefined;
  onChoose: (next: Record<string, string>) => void;
  onClose: () => void;
}

/** The buttons for every scene. */
function SceneTools({ current, onChoose, onClose }: ToolsProps) {
  const { t } = useLang();
  const { names, festivalNames } = useSceneLabels();
  return (
    <>
      <div className="theme-head">
        <h2 id="tools-title">{t('appearance.adminTools')}</h2>
        <button type="button" className="btn sm" aria-label={t('appearance.close')} onClick={onClose}>
          ×
        </button>
      </div>
      <p>{t('appearance.previewSceneOnThisPage')}</p>
      <Scenes
        title={t('appearance.season')}
        scenes={seasons}
        names={names}
        current={current}
        onChoose={(season) => onChoose({ season })}
      />
      <Scenes
        title={t('appearance.festival')}
        scenes={festivals}
        names={festivalNames}
        current={current}
        onChoose={(festival) => onChoose({ festival })}
      />
      <div className="confirm-actions">
        <button className="btn sm" disabled={!current} onClick={() => onChoose({})}>
          {t('appearance.resetPreview')}
        </button>
        <Link className="btn primary sm" to="/">
          {t('appearance.exitPreview')}
        </Link>
      </div>
    </>
  );
}

interface ScenesProps<Scene extends string> {
  title: string;
  scenes: readonly Scene[];
  names: Readonly<Record<Scene, string>>;
  current: string | undefined;
  onChoose: (scene: Scene) => void;
}

/** The buttons for the seasons, or for the festivals. */
function Scenes<Scene extends string>({ title, scenes, names, current, onChoose }: ScenesProps<Scene>) {
  return (
    <fieldset>
      <legend>{title}</legend>
      {scenes.map((scene) => (
        <button className="btn sm" key={scene} aria-pressed={current === scene} onClick={() => onChoose(scene)}>
          {names[scene]}
        </button>
      ))}
    </fieldset>
  );
}
