// The running camera: its best format, and what of it the browser lets a page change.
//
// The camera runs at the most detail it reports (up to 4K), then at the
// highest frame rate that keeps that detail (up to 120 fps): a sharp picture
// matters more here than a smooth one. The photo sent to be read is shrunk
// anyway, but "crop to the board and read again" cuts the board out of the
// original, where the extra detail counts. Lens aperture is not something any
// browser lets a web page control.

/** Highest frame rate asked for: above this, cameras switch to slow-motion formats with less detail. */
const MAX_FPS = 120;
/** What a camera runs at if it does not say. */
const USUAL_FPS = 30;
/** Most detail asked for: 4K. */
const MOST_DETAIL = { width: 3840, height: 2160 };
/** What the camera starts with, before it has said what it can do. */
const FIRST_SIZE = { width: { ideal: 1920 }, height: { ideal: 1080 } };
/** For ranges whose step the browser does not tell. */
const FINE_STEP = 0.1;

/** What a setting can be. */
interface Limits {
  min: number;
  max: number;
  step?: number;
}

/** What a camera can do, with the features some browsers report beyond the standard set. */
type Capabilities = MediaTrackCapabilities & {
  zoom?: Limits;
  torch?: boolean;
  /** in EV steps around the automatic exposure */
  exposureCompensation?: Limits;
};

/** Settings beyond the standard set, one at a time. */
type ExtraSetting = { zoom: number } | { torch: boolean } | { exposureCompensation: number };

/** A slider. */
export interface Range {
  min: number;
  max: number;
  step: number;
  value: number;
}

/** What the person can see and change of the running camera; null where the browser or the camera cannot. */
export interface CameraControls {
  /** what the camera is delivering, e.g. "1920×1080 · 60 fps" */
  format: string | null;
  zoom: Range | null;
  exposure: Range | null;
  torch: boolean | null;
}

/** Before a camera runs. */
export const NO_CONTROLS: CameraControls = { format: null, zoom: null, exposure: null, torch: null };

/** This camera, or without a choice the back camera of a phone, to point at a board. */
export const openCamera = (id: string | null): Promise<MediaStream> =>
  navigator.mediaDevices.getUserMedia({
    video: { ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: 'environment' } }), ...FIRST_SIZE },
    audio: false,
  });

/** Changes one setting. It fails if the camera cannot. */
export const adjust = (track: MediaStreamTrack, setting: ExtraSetting): Promise<void> =>
  track.applyConstraints({ advanced: [setting as MediaTrackConstraintSet] });

/** How much detail the camera gives. */
const pixels = ({ width = 0, height = 0 }: MediaTrackSettings): number => width * height;

/** The formats worth a try, best first: more detail, then more frames. */
function betterFormats(start: MediaTrackSettings, can: Capabilities): MediaTrackConstraints[] {
  const detail = {
    width: { ideal: Math.min(MOST_DETAIL.width, can.width?.max ?? 0) },
    height: { ideal: Math.min(MOST_DETAIL.height, can.height?.max ?? 0) },
  };
  const fps = Math.min(MAX_FPS, can.frameRate?.max ?? 0);
  const hasMore = detail.width.ideal * detail.height.ideal > pixels(start);
  const isFaster = fps > (start.frameRate ?? USUAL_FPS) + 1;
  const speed = isFaster ? { frameRate: { ideal: fps } } : {};
  const sameSize = { width: { ideal: start.width }, height: { ideal: start.height } };
  return [...(hasMore ? [{ ...detail, ...speed }] : []), ...(isFaster ? [{ ...sameSize, ...speed }] : [])];
}

/** More pixels, or as many pixels at a higher frame rate. */
function isBetter(now: MediaTrackSettings, start: MediaTrackSettings): boolean {
  if (pixels(now) !== pixels(start)) return pixels(now) > pixels(start);
  return (now.frameRate ?? 0) > (start.frameRate ?? 0) + 1;
}

/**
 * Move the running camera to its best format. Each try is checked, and
 * anything that leaves fewer pixels than the camera started with is undone.
 */
async function switchToBestFormat(track: MediaStreamTrack, can: Capabilities): Promise<void> {
  const start = track.getSettings();
  const formats = betterFormats(start, can);
  if (!formats.length) return;
  for (const format of formats) {
    try {
      await track.applyConstraints(format);
      if (isBetter(track.getSettings(), start)) return;
    } catch {
      // the camera refused this combination: try the next one
    }
  }
  const { width, height, frameRate = USUAL_FPS } = start;
  // if that fails as well, keep whatever the camera gives
  await track
    .applyConstraints({ width: { ideal: width }, height: { ideal: height }, frameRate: { ideal: frameRate } })
    .catch(() => {});
}

/** A slider for a setting, or null if there is nothing to choose. */
const rangeOf = (limits: Limits | undefined, value?: number): Range | null =>
  limits && limits.max > limits.min
    ? { min: limits.min, max: limits.max, step: limits.step || FINE_STEP, value: value ?? limits.min }
    : null;

/** What the camera is delivering, in a few signs. */
function describe({ width, height, frameRate }: MediaTrackSettings): string | null {
  if (!width || !height) return null;
  return `${width}×${height}${frameRate ? ` · ${Math.round(frameRate)} fps` : ''}`;
}

/** Gets the best out of a camera that has just started, and tells what can be changed. */
export async function setUp(track: MediaStreamTrack): Promise<CameraControls> {
  // older browsers do not tell what a camera can do
  const can: Capabilities = track.getCapabilities?.() ?? {};
  await switchToBestFormat(track, can);
  const settings: MediaTrackSettings & { zoom?: number } = track.getSettings();
  return {
    format: describe(settings),
    zoom: rangeOf(can.zoom, settings.zoom),
    exposure: rangeOf(can.exposureCompensation, 0),
    torch: can.torch ? false : null,
  };
}
