// The live camera for "Import a board from a picture": shows what the camera
// sees, takes one photo and hands it over as a JPEG, exactly like an uploaded
// picture. The video itself never leaves the browser; only the photo the
// person takes is sent to be read. The camera is switched off as soon as this
// view closes (photo taken, closed, or the card hidden).
import { plainSpaces } from '@gomoku/shared/text';
import { useLang } from '../i18n/index.tsx';
import type { MessageKey } from '../i18n/index.tsx';
import { onMac } from '../vision/cameraDevices.ts';
import type { Camera } from '../vision/cameraDevices.ts';
import { NightExposure } from '../vision/capture.ts';
import { useCamera } from '../vision/useCamera.ts';
import { Check } from './Check.tsx';

const lensNotes = {
  desk: 'photo.looksDownAtDeskGood',
  iphone: 'photo.iphoneCameraThroughContinuityCamera',
  external: 'photo.iphoneOrAddedCamera',
  builtin: 'photo.builtInCamera',
  multi: 'photo.severalLensesInOnePhone',
  ultra: 'photo.extraWideCurvedEdges',
  tele: 'photo.zoomedIn',
} satisfies Record<NonNullable<Camera['kind']>, MessageKey>;

/** The camera view with its controls. `onPhoto` receives the JPEG; `onClose` is called when the person closes it. */
export default function CameraCapture({ onPhoto, onClose }: { onPhoto: (photo: Blob) => void; onClose: () => void }) {
  const { t, num } = useLang();
  const {
    videoRef,
    ready,
    problem,
    active,
    cameras,
    zoom,
    exposure,
    exposureOn,
    night,
    shooting,
    shotFailed,
    format,
    torch,
    choose,
    changeZoom,
    changeExposure,
    switchExposure,
    switchNight,
    switchTorch,
    snap,
  } = useCamera(onPhoto);

  const problemText = (name: string) =>
    name === 'NotAllowedError' || name === 'SecurityError'
      ? t('photo.browserIsNotAllowedTo')
      : name === 'NotFoundError' || name === 'OverconstrainedError'
        ? t('photo.noCameraWasFoundOn')
        : name === 'NotReadableError'
          ? t('photo.cameraCouldNotStartAnother')
          : t('photo.cameraCouldNotBeOpened', { name });

  /**
   * The name the device gives, with the side in front when the name does not
   * say it in the page's language, and a short note on what the camera is.
   */
  const sideWords = plainSpaces(t('photo.cameraSideWords')) // no marks for line breaks inside the words
    .toLowerCase()
    .split('|')
    .map((word) => word.trim())
    .filter(Boolean);
  const nameOf = (c: Camera, i: number) => {
    const side =
      c.facing === 'back' ? t('photo.backCamera') : c.facing === 'front' ? t('photo.frontCamera') : t('photo.camera');
    const label = c.label.toLowerCase();
    const saysSide = sideWords.some((word) => label.includes(word));
    const plain = c.facing === 'unknown';
    const name = !c.label ? `${side} ${num(i + 1)}` : saysSide || plain ? c.label : `${side} · ${c.label}`;
    const note = c.main ? t('photo.mainLensRecommended') : c.kind && t(lensNotes[c.kind]);
    return note ? `${name} (${note})` : name;
  };

  const mac = onMac();
  /** no iPhone or other added camera is offered: explain how to add the iPhone */
  const onlyBuiltIn = !cameras.some((c) => c.kind === 'iphone' || c.kind === 'external');
  const hasDesk = cameras.some((c) => c.kind === 'desk');

  return (
    <div className="ns-camera">
      <video ref={videoRef} hidden={!!problem} playsInline muted autoPlay aria-label={t('photo.cameraView')} />
      {problem ? (
        <p className="notice small" role="alert">
          {problemText(problem)}
        </p>
      ) : (
        <p className="muted small">{t('photo.getAllFourCornersOf')}</p>
      )}
      {shotFailed && !problem && (
        <p className="notice small" role="alert">
          {t('common.tryAgain')}
        </p>
      )}
      {/* also beside a problem: another camera may work */}
      {cameras.length > 1 && (
        <label className="ns-camera-pick small">
          <span>{t('photo.camera')}</span>
          <select
            value={active ?? ''}
            onChange={(e) => choose(e.target.value)}
            disabled={!(ready || problem) || shooting}
          >
            {!cameras.some((c) => c.id === active) && <option value="">{t('photo.currentCamera')}</option>}
            {cameras.map((c, i) => (
              <option key={c.id} value={c.id}>
                {nameOf(c, i)}
              </option>
            ))}
          </select>
        </label>
      )}
      {!problem && night && <p className="muted small">{t('photo.nightModeIsOnHold')}</p>}
      {!problem && ready && (
        <details className="ns-more small">
          <summary>{t('photo.cameraSettings')}</summary>
          {format && <span className="muted mono">{t('photo.cameraIsSending', { format })}</span>}
          {zoom && (
            <label className="ns-camera-pick">
              <span>{t('photo.zoom')}</span>
              <input
                type="range"
                min={zoom.min}
                max={zoom.max}
                step={zoom.step}
                value={zoom.value}
                onChange={(e) => changeZoom(Number(e.target.value))}
              />
              <span className="mono">{zoom.value.toFixed(1)}×</span>
            </label>
          )}
          <div className="ns-camera-options">
            {exposure && (
              <Check checked={exposureOn} onChange={switchExposure} disabled={shooting}>
                {t('photo.adjustExposure')}
              </Check>
            )}
            <Check checked={night} onChange={switchNight} disabled={shooting}>
              {t('photo.nightMode')}
            </Check>
          </div>
          {exposure && exposureOn && (
            <label className="ns-camera-pick">
              <span>{t('photo.light')}</span>
              <input
                type="range"
                min={exposure.min}
                max={exposure.max}
                step={exposure.step}
                value={exposure.value}
                onChange={(e) => changeExposure(Number(e.target.value))}
              />
              <span className="mono">
                {exposure.value > 0 ? '+' : ''}
                {exposure.value.toFixed(1)} EV
              </span>
            </label>
          )}
          {night && (
            <p className="muted">{t('photo.nightModeCombinesFramesOf', { frames: NightExposure.maxFrames })}</p>
          )}
          {mac && onlyBuiltIn && <p className="muted">{t('photo.onMacYouCanUse')}</p>}
          {mac && !hasDesk && <p className="muted">{t('photo.deskViewThisBrowserDoes')}</p>}
        </details>
      )}
      <div className="widget-controls">
        {!problem && (
          <button className="btn primary" onClick={snap} disabled={!ready || shooting}>
            {shooting ? t('photo.takingItHoldStill') : ready ? t('photo.takePhoto') : t('photo.openingCamera')}
          </button>
        )}
        {!problem && torch !== null && (
          <button
            className="btn"
            aria-pressed={torch}
            onClick={switchTorch}
            disabled={shooting}
            title={t('photo.lightStaysOnUntilYou')}
          >
            {torch ? t('photo.flashOff') : t('photo.flashOn')}
          </button>
        )}
        <button className="btn" onClick={onClose} disabled={shooting}>
          {t('photo.closeCamera')}
        </button>
      </div>
    </div>
  );
}
