// The live camera for "Import a board from a picture": shows what the camera
// sees, takes one photo and hands it over as a JPEG, exactly like an uploaded
// picture. The video itself never leaves the browser; only the photo the
// person takes is sent to be read. The camera is switched off as soon as this
// view closes (photo taken, closed, or the card hidden).
import type { ReactNode } from 'react';
import { plainSpaces } from '@gomoku/shared/text';
import { useLang } from '../i18n/index.tsx';
import type { MessageKey } from '../i18n/index.tsx';
import { onMac } from '../vision/cameraDevices.ts';
import type { Camera } from '../vision/cameraDevices.ts';
import type { Range } from '../vision/cameraTrack.ts';
import { NightExposure } from '../vision/capture.ts';
import { useCamera } from '../vision/useCamera.ts';
import { Check } from './Check.tsx';

/** What a camera is, in a few words. */
const LENS_NOTES = {
  desk: 'photo.looksDownAtDeskGood',
  iphone: 'photo.iphoneCameraThroughContinuityCamera',
  external: 'photo.iphoneOrAddedCamera',
  builtin: 'photo.builtInCamera',
  multi: 'photo.severalLensesInOnePhone',
  ultra: 'photo.extraWideCurvedEdges',
  tele: 'photo.zoomedIn',
} satisfies Record<NonNullable<Camera['kind']>, MessageKey>;

/** Which way a camera looks. */
const SIDES = {
  back: 'photo.backCamera',
  front: 'photo.frontCamera',
  unknown: 'photo.camera',
} satisfies Record<Camera['facing'], MessageKey>;

/** By the name of the browser's error. */
const PROBLEMS: Readonly<Record<string, MessageKey>> = {
  NotAllowedError: 'photo.browserIsNotAllowedTo',
  SecurityError: 'photo.browserIsNotAllowedTo',
  NotFoundError: 'photo.noCameraWasFoundOn',
  OverconstrainedError: 'photo.noCameraWasFoundOn',
  NotReadableError: 'photo.cameraCouldNotStartAnother',
};

type CameraState = ReturnType<typeof useCamera>;

interface Props {
  /** receives the JPEG */
  onPhoto: (photo: Blob) => void;
  onClose: () => void;
}

/** The camera view with its controls. */
export default function CameraCapture({ onPhoto, onClose }: Props) {
  const { t } = useLang();
  const camera = useCamera(onPhoto);
  const { videoRef, ready, problem, cameras, night, shotFailed } = camera;
  return (
    <div className="ns-camera">
      <video ref={videoRef} hidden={!!problem} playsInline muted autoPlay aria-label={t('photo.cameraView')} />
      {problem ? (
        <p className="notice small" role="alert">
          {t(PROBLEMS[problem] ?? 'photo.cameraCouldNotBeOpened', { name: problem })}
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
      {cameras.length > 1 && <CameraPicker camera={camera} />}
      {!problem && night && <p className="muted small">{t('photo.nightModeIsOnHold')}</p>}
      {!problem && ready && <CameraSettings camera={camera} />}
      <CameraButtons camera={camera} onClose={onClose} />
    </div>
  );
}

/**
 * The name the device gives, with the side in front when the name does not
 * say it in the page's language, and a short note on what the camera is.
 */
function useCameraName(): (camera: Camera, index: number) => string {
  const { t, num } = useLang();
  const sideWords = plainSpaces(t('photo.cameraSideWords')) // no marks for line breaks inside the words
    .toLowerCase()
    .split('|')
    .map((word) => word.trim())
    .filter(Boolean);
  const nameOf = ({ facing, label }: Camera, index: number) => {
    const side = t(SIDES[facing]);
    if (!label) return `${side} ${num(index + 1)}`;
    const saysSide = sideWords.some((word) => label.toLowerCase().includes(word));
    return saysSide || facing === 'unknown' ? label : `${side} · ${label}`;
  };
  const noteOn = ({ main, kind }: Camera) => (main ? t('photo.mainLensRecommended') : kind && t(LENS_NOTES[kind]));
  return (camera, index) => {
    const note = noteOn(camera);
    return nameOf(camera, index) + (note ? ` (${note})` : '');
  };
}

/** The list of cameras. */
function CameraPicker({ camera: { active, cameras, choose, ready, problem, shooting } }: { camera: CameraState }) {
  const { t } = useLang();
  const nameOf = useCameraName();
  return (
    <label className="ns-camera-pick small">
      <span>{t('photo.camera')}</span>
      <select
        value={active ?? ''}
        onChange={(event) => choose(event.target.value)}
        disabled={!(ready || problem) || shooting}
      >
        {!cameras.some(({ id }) => id === active) && <option value="">{t('photo.currentCamera')}</option>}
        {cameras.map((camera, i) => (
          <option key={camera.id} value={camera.id}>
            {nameOf(camera, i)}
          </option>
        ))}
      </select>
    </label>
  );
}

interface SliderProps {
  label: string;
  range: Range;
  onChange: (value: number) => void;
  /** the value in words */
  children: ReactNode;
}

/** A setting of the camera between two values. */
const Slider = ({ label, range: { min, max, step, value }, onChange, children }: SliderProps) => (
  <label className="ns-camera-pick">
    <span>{label}</span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    />
    <span className="mono">{children}</span>
  </label>
);

/** Zoom, exposure and night mode, as far as the camera has them. */
function CameraSettings({ camera }: { camera: CameraState }) {
  const { t } = useLang();
  const { format, zoom, exposure, exposureOn, night, shooting } = camera;
  return (
    <details className="ns-more small">
      <summary>{t('photo.cameraSettings')}</summary>
      {format && <span className="muted mono">{t('photo.cameraIsSending', { format })}</span>}
      {zoom && (
        <Slider label={t('photo.zoom')} range={zoom} onChange={camera.changeZoom}>
          {zoom.value.toFixed(1)}×
        </Slider>
      )}
      <div className="ns-camera-options">
        {exposure && (
          <Check checked={exposureOn} onChange={camera.switchExposure} disabled={shooting}>
            {t('photo.adjustExposure')}
          </Check>
        )}
        <Check checked={night} onChange={camera.switchNight} disabled={shooting}>
          {t('photo.nightMode')}
        </Check>
      </div>
      {exposure && exposureOn && (
        <Slider label={t('photo.light')} range={exposure} onChange={camera.changeExposure}>
          {exposure.value > 0 && '+'}
          {exposure.value.toFixed(1)} EV
        </Slider>
      )}
      {night && <p className="muted">{t('photo.nightModeCombinesFramesOf', { frames: NightExposure.maxFrames })}</p>}
      {onMac() && <MacTips cameras={camera.cameras} />}
    </details>
  );
}

/** How to get an iPhone or Desk View into the list, as long as they are not there. */
function MacTips({ cameras }: { cameras: readonly Camera[] }) {
  const { t } = useLang();
  const has = (...kinds: Camera['kind'][]) => cameras.some(({ kind }) => kinds.includes(kind));
  return (
    <>
      {!has('iphone', 'external') && <p className="muted">{t('photo.onMacYouCanUse')}</p>}
      {!has('desk') && <p className="muted">{t('photo.deskViewThisBrowserDoes')}</p>}
    </>
  );
}

/** Take the photo, switch the light, close the camera. */
function CameraButtons({ camera, onClose }: { camera: CameraState; onClose: () => void }) {
  const { t } = useLang();
  const { problem, ready, shooting, torch, snap, switchTorch } = camera;
  const takePhoto = ready ? t('photo.takePhoto') : t('photo.openingCamera');
  return (
    <div className="widget-controls">
      {!problem && (
        <button className="btn primary" onClick={() => void snap()} disabled={!ready || shooting}>
          {shooting ? t('photo.takingItHoldStill') : takePhoto}
        </button>
      )}
      {!problem && torch !== null && (
        <button
          className="btn"
          aria-pressed={torch}
          onClick={() => void switchTorch()}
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
  );
}
