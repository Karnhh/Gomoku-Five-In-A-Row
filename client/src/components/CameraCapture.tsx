// The live camera for "Import a board from a picture": shows what the camera
// sees, takes one photo and hands it over as a JPEG, exactly like an uploaded
// picture. The video itself never leaves the browser; only the photo the
// person takes is sent to be read. The camera is switched off as soon as this
// view closes (photo taken, closed, or the card hidden).
//
// Every camera the browser reports can be chosen from a list: front and back,
// each back lens, several front cameras, and on a Mac the iPhone (Continuity
// Camera) and Desk View when macOS offers them. Browsers only name cameras
// after permission is given, so the list appears once the first camera runs,
// and it refreshes by itself when a camera comes or goes (an iPhone nearby).
//
// Asked for "a back camera", iPhones give a virtual camera that switches
// between lenses by itself (e.g. "Back Dual Wide Camera"), which often starts
// on the ultra-wide lens: wide, with curved edges that spoil the grid geometry.
// So once the names are known, the view moves to the main back lens.
//
// Zoom and the flash light are offered only when the browser says the camera
// supports them. Two options are off until the person turns them on:
//   - exposure: brighter or darker than the camera's automatic choice (only
//     when the browser can change it);
//   - night mode: the photo is made from the frames of about one second,
//     averaged to remove noise and then brightened. Real long exposures are
//     not available to web pages in most browsers, so this is done in the page
//     and works everywhere; the camera must be held still.
//
// The camera runs at the most detail it reports (up to 4K), then at the
// highest frame rate that keeps that detail (up to 120 fps): a sharp picture
// matters more here than a smooth one. The photo sent to be read is shrunk
// anyway, but "crop to the board and read again" cuts the board out of the
// original, where the extra detail counts. Lens aperture is not something any
// browser lets a web page control.
//
// Pressing the shutter clicks and buzzes where the device allows it: the
// click is muted by an iPhone's silent switch (elsewhere it follows the media
// volume), and the buzz uses the Vibration API (Android) or the tap iPhones
// give when a switch control flips (Safari 18 and later).
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n.tsx';

/** False on old browsers, and on plain-http addresses other than localhost, where browsers hide the camera API. */
export const canUseLiveCamera = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

type Facing = 'back' | 'front' | 'unknown';
/**
 * What a camera is, from its name: Desk View, an iPhone used from a Mac, a
 * computer's built-in camera, some other added camera, or one lens of a phone
 * (several lenses in one, extra wide, zoomed).
 */
type Kind = 'desk' | 'iphone' | 'builtin' | 'external' | 'multi' | 'ultra' | 'tele' | null;
interface Camera {
  id: string;
  label: string;
  facing: Facing;
  kind: Kind;
  main: boolean;
}

/** Camera features some browsers report beyond the standard set. */
interface ExtraCapabilities {
  zoom?: { min: number; max: number; step?: number };
  torch?: boolean;
  /** in EV steps around the automatic exposure */
  exposureCompensation?: { min: number; max: number; step?: number };
  frameRate?: { min: number; max: number };
  width?: { min: number; max: number };
  height?: { min: number; max: number };
}

/** Highest frame rate asked for: above this, cameras switch to slow-motion formats with less detail. */
const MAX_FPS = 120;
/** Most detail asked for: 4K. */
const MAX_W = 3840;
const MAX_H = 2160;

/**
 * Move the running camera to its best format: the most detail it offers, then
 * the highest frame rate that keeps it. Each try is checked, and anything that
 * leaves fewer pixels than the camera started with is undone.
 */
async function bestFormat(track: MediaStreamTrack, caps: ExtraCapabilities): Promise<void> {
  const start = track.getSettings();
  const pixels = (s: MediaTrackSettings) => (s.width ?? 0) * (s.height ?? 0);
  const startSize = { width: { ideal: start.width }, height: { ideal: start.height } };
  const big = {
    width: { ideal: Math.min(MAX_W, caps.width?.max ?? 0) },
    height: { ideal: Math.min(MAX_H, caps.height?.max ?? 0) },
  };
  const fps = Math.min(MAX_FPS, caps.frameRate?.max ?? 0);
  const more = big.width.ideal * big.height.ideal > pixels(start);
  const faster = fps > (start.frameRate ?? 30) + 1;
  if (!more && !faster) return;
  const tries: MediaTrackConstraints[] = [
    ...(more ? [{ ...big, ...(faster ? { frameRate: { ideal: fps } } : {}) }] : []),
    ...(faster ? [{ ...startSize, frameRate: { ideal: fps } }] : []),
  ];
  // A try counts only if it really improved: more pixels, or as many pixels at a higher frame rate.
  // One that fails or brings nothing does not stop the next one.
  const improved = (s: MediaTrackSettings) =>
    pixels(s) > pixels(start) || (pixels(s) === pixels(start) && (s.frameRate ?? 0) > (start.frameRate ?? 0) + 1);
  for (const constraints of tries) {
    try {
      await track.applyConstraints(constraints);
      if (improved(track.getSettings())) return;
    } catch {
      // the camera refused this combination: try the next one
    }
  }
  try {
    await track.applyConstraints({ ...startSize, frameRate: { ideal: start.frameRate ?? 30 } });
  } catch {
    // keep whatever the camera gives
  }
}

let audio: AudioContext | null = null;

/**
 * A short "chk-chk", made on the spot from two bursts of filtered noise. On
 * iPhones the page first asks to be treated as ambient sound, which the
 * silent switch mutes. Web pages cannot read whether other phones are on
 * silent, so there the click follows the media volume.
 */
function shutterSound(): void {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
    audio ??= new AudioContext();
    const ctx = audio;
    if (ctx.state === 'suspended') void ctx.resume();
    const burst = (at: number, frequency: number, seconds: number) => {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(at);
    };
    burst(ctx.currentTime, 3200, 0.05);
    burst(ctx.currentTime + 0.07, 2200, 0.08);
  } catch {
    // no sound is fine
  }
}

/**
 * A short buzz where the device can: the Vibration API (Android), otherwise
 * the haptic tap an iPhone gives when a switch control flips (Safari 18+, a
 * widely used workaround, since Safari has no Vibration API).
 */
function shutterBuzz(): void {
  if (typeof navigator.vibrate === 'function' && navigator.vibrate(30)) return;
  const label = document.createElement('label');
  label.ariaHidden = 'true';
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  label.remove();
}
interface Range {
  min: number;
  max: number;
  step: number;
  value: number;
}

/** Choices kept while the page is open (not stored anywhere): the camera, and the two options. */
let lastChoice: string | null = null;
let exposureWanted = false;
let nightWanted = false;

/** The next new frame of the video (or a short wait where the browser cannot tell). */
function nextFrame(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, 120);
    if ('requestVideoFrameCallback' in video)
      video.requestVideoFrameCallback(() => {
        clearTimeout(timer);
        resolve();
      });
  });
}

/** Night mode gathers frames for this long, at most NIGHT_MAX_FRAMES of them, spread evenly. */
export const NIGHT_MS = 1000;
/** Most frames night mode averages, whatever the camera's frame rate. */
export const NIGHT_MAX_FRAMES = 30;

/**
 * Night mode: average the frames of about one second (noise cancels out, the
 * picture stays), then brighten so that the brightest 1% of the picture
 * reaches white, by at most 3×. Gathering for a fixed time rather than a fixed
 * number of frames keeps the light collected the same at 30, 60 or 120 fps.
 * Made at no more than 1280 px, the size the picture is sent at anyway.
 */
async function nightShot(video: HTMLVideoElement): Promise<Blob | null> {
  const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
  const w = Math.max(1, Math.round(video.videoWidth * scale));
  const h = Math.max(1, Math.round(video.videoHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const sum = new Float32Array(w * h * 3);
  const start = performance.now();
  const gap = NIGHT_MS / NIGHT_MAX_FRAMES;
  let frames = 0;
  let last = -Infinity;
  while (frames < NIGHT_MAX_FRAMES && (frames === 0 || performance.now() - start < NIGHT_MS)) {
    await nextFrame(video);
    const now = performance.now();
    if (now - last < gap * 0.8) continue; // at high frame rates, spread the frames over the whole second
    last = now;
    frames++;
    ctx.drawImage(video, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    for (let i = 0, j = 0; i < d.length; i += 4, j += 3) {
      sum[j] += d[i];
      sum[j + 1] += d[i + 1];
      sum[j + 2] += d[i + 2];
    }
  }
  const histogram = new Uint32Array(256);
  for (let j = 0; j < sum.length; j += 3) {
    const y = (0.299 * sum[j] + 0.587 * sum[j + 1] + 0.114 * sum[j + 2]) / frames;
    histogram[Math.min(255, Math.floor(y))]++;
  }
  let seen = 0;
  let bright = 255;
  for (let v = 255; v >= 0; v--) {
    seen += histogram[v];
    if (seen >= w * h * 0.01) {
      bright = v;
      break;
    }
  }
  const gain = Math.min(3, Math.max(1, 255 / Math.max(1, bright))) / frames;
  const out = ctx.createImageData(w, h);
  for (let i = 0, j = 0; i < out.data.length; i += 4, j += 3) {
    out.data[i] = sum[j] * gain;
    out.data[i + 1] = sum[j + 1] * gain;
    out.data[i + 2] = sum[j + 2] * gain;
    out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
}

/** A Mac (not an iPad, which also says "Macintosh" but has a touch screen). */
const onMac = () =>
  typeof navigator !== 'undefined' && /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints <= 1;

function facingOf(device: MediaDeviceInfo): Facing {
  const modes = (device as InputDeviceInfo).getCapabilities?.().facingMode ?? [];
  if (modes.includes('environment')) return 'back';
  if (modes.includes('user')) return 'front';
  const label = device.label.toLowerCase();
  if (/back|rear|environment|world|หลัง/.test(label)) return 'back';
  if (/front|user|face|selfie|หน้า/.test(label)) return 'front';
  return 'unknown';
}

/** Names as macOS, iOS and Android give them, in English and Thai. */
function kindOf(label: string): Kind {
  const l = label.toLowerCase();
  if (/desk ?view|โต๊ะ/.test(l)) return 'desk';
  if (/iphone/.test(l)) return 'iphone';
  if (/dual|triple|คู่|สามตัว|สามเลนส์/.test(l)) return 'multi';
  if (/ultra ?wide|อัลตร้าไวด์|อัลตราไวด์/.test(l)) return 'ultra';
  if (/tele|เทเล/.test(l)) return 'tele';
  return null;
}

/**
 * The main back camera: the plain one. Phones name their other lenses by
 * adding words to its name ("Back Camera" → "Back Ultra Wide Camera"), so among
 * the back cameras without such words the shortest name wins; on a tie (names
 * like "camera2 0, facing back") the browser's order decides.
 */
function mainBack(cameras: Omit<Camera, 'main'>[]): string | null {
  let best: Omit<Camera, 'main'> | null = null;
  for (const c of cameras) {
    if (c.facing !== 'back' || !c.label || c.kind) continue;
    if (!best || c.label.length < best.label.length) best = c;
  }
  return best?.id ?? null;
}

const BUILT_IN = /facetime|macbook|imac|built-?in|integrated|studio display/i;

/**
 * Cameras whose name says nothing about their side. On a Mac an iPhone camera
 * is named after the phone ("Pat Camera", not "iPhone Camera"), but it comes
 * with a Desk View partner of the same name ("Pat Desk View Camera"); that
 * pair is how it is recognised. Built-in cameras are recognised by name.
 */
function nameTheRest<T extends { label: string; facing: Facing; kind: Kind }>(cameras: T[]): T[] {
  const desks = cameras.filter((c) => c.kind === 'desk').map((c) => c.label.toLowerCase());
  return cameras.map((c) => {
    if (c.kind || c.facing !== 'unknown' || !c.label) return c;
    if (BUILT_IN.test(c.label)) return { ...c, kind: 'builtin' };
    const base = c.label
      .replace(/camera|กล้อง/gi, '')
      .trim()
      .toLowerCase();
    if (base && desks.some((d) => d.includes(base))) return { ...c, kind: 'iphone' };
    return onMac() ? { ...c, kind: 'external' } : c;
  });
}

/**
 * Every camera the browser reports, in this order: the main back lens, Desk
 * View (made for a board lying on a desk), other back lenses, an iPhone used
 * from a Mac, other added cameras, front cameras, built-in cameras, the rest;
 * each group in the browser's order.
 */
async function listCameras(): Promise<Camera[]> {
  const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[]);
  const found = nameTheRest(
    devices
      .filter((d) => d.kind === 'videoinput' && d.deviceId)
      .map((d) => ({ id: d.deviceId, label: d.label, facing: facingOf(d), kind: kindOf(d.label) })),
  );
  const main = mainBack(found);
  const rank = (c: Camera) =>
    c.main
      ? 0
      : c.kind === 'desk'
        ? 1
        : c.facing === 'back'
          ? 2
          : c.kind === 'iphone'
            ? 3
            : c.kind === 'external'
              ? 4
              : c.facing === 'front'
                ? 5
                : c.kind === 'builtin'
                  ? 6
                  : 7;
  return found
    .map((c, i) => ({ ...c, main: c.id === main, i }))
    .sort((a, b) => rank(a) - rank(b) || a.i - b.i)
    .map(({ i: _i, ...c }) => c);
}

/** The camera view with its controls. `onPhoto` receives the JPEG; `onClose` is called when the person closes it. */
export default function CameraCapture({ onPhoto, onClose }: { onPhoto: (photo: Blob) => void; onClose: () => void }) {
  const { t, lang } = useLang();
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  /** the camera asked for; null = let the browser pick a back camera */
  const [wanted, setWanted] = useState<string | null>(lastChoice);
  /** the camera actually running */
  const [active, setActive] = useState<string | null>(null);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** null when this camera cannot zoom */
  const [zoom, setZoom] = useState<Range | null>(null);
  /** null when the browser cannot change this camera's exposure */
  const [exposure, setExposure] = useState<Range | null>(null);
  const [exposureOn, setExposureOn] = useState(exposureWanted);
  const [night, setNight] = useState(nightWanted);
  /** a night-mode photo is being made */
  const [shooting, setShooting] = useState(false);
  /** what the camera is delivering, e.g. "1920×1080 · 60 fps" */
  const [format, setFormat] = useState<string | null>(null);
  /** null when this camera has no light the browser can switch */
  const [torch, setTorch] = useState<boolean | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setReady(false);
    setProblem(null);
    setZoom(null);
    setTorch(null);
    setExposure(null);
    setFormat(null);
    const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    const video: MediaTrackConstraints = wanted
      ? { deviceId: { exact: wanted }, ...size }
      : { facingMode: { ideal: 'environment' }, ...size }; // the back camera of a phone, to point at a board
    navigator.mediaDevices
      .getUserMedia({ video, audio: false })
      .then(async (s) => {
        if (cancelled) {
          s.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = s;
        const track = s.getVideoTracks()[0];
        trackRef.current = track ?? null;
        const el = videoRef.current;
        if (el) {
          el.srcObject = s;
          await el.play().catch(() => {});
        }
        const caps = (track?.getCapabilities?.() ?? {}) as ExtraCapabilities;
        if (track) await bestFormat(track, caps);
        if (cancelled) return;
        const now = track?.getSettings();
        if (now?.width && now.height)
          setFormat(`${now.width}×${now.height}${now.frameRate ? ` · ${Math.round(now.frameRate)} fps` : ''}`);
        setReady(true);
        const settings = (track?.getSettings() ?? {}) as MediaTrackSettings & { zoom?: number };
        if (caps.zoom && caps.zoom.max > caps.zoom.min) {
          setZoom({
            min: caps.zoom.min,
            max: caps.zoom.max,
            step: caps.zoom.step || 0.1,
            value: settings.zoom ?? caps.zoom.min,
          });
        }
        if (caps.torch) setTorch(false);
        const ev = caps.exposureCompensation;
        if (ev && ev.max > ev.min) {
          setExposure({ min: ev.min, max: ev.max, step: ev.step || 0.1, value: 0 });
          if (exposureWanted)
            void track
              .applyConstraints({ advanced: [{ exposureCompensation: 0 } as MediaTrackConstraintSet] })
              .catch(() => {});
        }
        const running = settings.deviceId ?? wanted;
        setActive(running);
        const found = await listCameras();
        if (cancelled) return;
        setCameras(found);
        // first opening, no camera chosen yet: move from the browser's pick to the main back lens
        const main = found.find((c) => c.main);
        if (!wanted && main && main.id !== running) choose(main.id);
      })
      .catch((e: DOMException) => {
        if (cancelled) return;
        // a remembered camera that is gone (unplugged, an iPhone walked away): fall back to the default one
        if (wanted && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
          lastChoice = null;
          setWanted(null);
          return;
        }
        setProblem(e.name);
      });
    return () => {
      cancelled = true;
      trackRef.current = null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [wanted]);

  // a camera came or went (an iPhone nearby, a webcam plugged in): refresh the list
  useEffect(() => {
    if (!ready) return;
    const refresh = () => {
      void listCameras().then(setCameras);
    };
    navigator.mediaDevices.addEventListener?.('devicechange', refresh);
    return () => navigator.mediaDevices.removeEventListener?.('devicechange', refresh);
  }, [ready]);

  function choose(id: string) {
    lastChoice = id;
    setWanted(id);
  }

  function changeZoom(value: number) {
    if (!zoom) return;
    setZoom({ ...zoom, value });
    void trackRef.current?.applyConstraints({ advanced: [{ zoom: value } as MediaTrackConstraintSet] }).catch(() => {});
  }

  function changeExposure(value: number) {
    if (!exposure) return;
    setExposure({ ...exposure, value });
    void trackRef.current
      ?.applyConstraints({ advanced: [{ exposureCompensation: value } as MediaTrackConstraintSet] })
      .catch(() => {});
  }

  function switchExposure(on: boolean) {
    exposureWanted = on;
    setExposureOn(on);
    if (!on) changeExposure(0); // back to the camera's own choice
  }

  function switchNight(on: boolean) {
    nightWanted = on;
    setNight(on);
  }

  function switchTorch() {
    const next = !torch;
    trackRef.current
      ?.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
      .then(() => setTorch(next))
      .catch(() => setTorch(null)); // the camera said it could, but it cannot: hide the button
  }

  function snap() {
    const el = videoRef.current;
    if (!el || !el.videoWidth) return;
    shutterSound();
    shutterBuzz();
    if (night) {
      setShooting(true);
      void nightShot(el).then((photo) => {
        setShooting(false);
        if (photo) onPhoto(photo);
      });
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext('2d')?.drawImage(el, 0, 0);
    canvas.toBlob(
      (photo) => {
        if (photo) onPhoto(photo);
      },
      'image/jpeg',
      0.92,
    );
  }

  const problemText = (name: string) =>
    name === 'NotAllowedError' || name === 'SecurityError'
      ? t(
          'เบราว์เซอร์ไม่ได้รับอนุญาตให้ใช้กล้อง ตรวจสิทธิ์กล้องในการตั้งค่าของเบราว์เซอร์แล้วเปิดกล้องอีกครั้ง หรือเลือกรูปแทน',
          'The browser is not allowed to use the camera. Check its camera permission in the browser settings and open the camera again, or choose a picture instead.',
        )
      : name === 'NotFoundError' || name === 'OverconstrainedError'
        ? t('ไม่พบกล้องบนเครื่องนี้ ใช้ปุ่มเลือกรูปแทนได้', 'No camera was found on this device. Choose a picture instead.')
        : name === 'NotReadableError'
          ? t(
              'เปิดกล้องไม่ได้ อาจมีแอปอื่นใช้กล้องอยู่ ลองอีกครั้งหรือเลือกรูปแทน',
              'The camera could not start; another app may be using it. Try again, or choose a picture instead.',
            )
          : t(
              `เปิดกล้องไม่ได้ (${name}) ลองเลือกรูปแทน`,
              `The camera could not be opened (${name}). Try choosing a picture instead.`,
            );

  /**
   * The name the device gives, with the side in front when the name does not
   * say it in the page's language, and a short note on what the camera is.
   */
  const nameOf = (c: Camera, i: number) => {
    const side =
      c.facing === 'back'
        ? t('กล้องหลัง', 'Back camera')
        : c.facing === 'front'
          ? t('กล้องหน้า', 'Front camera')
          : t('กล้อง', 'Camera');
    const saysSide = lang === 'th' ? /หน้า|หลัง/.test(c.label) : /front|back|rear|facing/i.test(c.label);
    const plain = c.facing === 'unknown';
    const name = !c.label ? `${side} ${i + 1}` : saysSide || plain ? c.label : `${side} · ${c.label}`;
    const note = c.main
      ? t('เลนส์หลัก แนะนำ', 'main lens, recommended')
      : c.kind === 'desk'
        ? t('มองโต๊ะจากด้านบน เหมาะกับกระดานบนโต๊ะ', 'looks down at the desk, good for a board on a table')
        : c.kind === 'iphone'
          ? t('กล้อง iPhone ผ่าน Continuity Camera', 'the iPhone camera, through Continuity Camera')
          : c.kind === 'external'
            ? t('iPhone หรือกล้องที่ต่อเพิ่ม', 'an iPhone or an added camera')
            : c.kind === 'builtin'
              ? t('กล้องในตัวเครื่อง', 'built-in camera')
              : c.kind === 'multi'
                ? t('รวมหลายเลนส์ เครื่องสลับเลนส์เอง', 'several lenses in one, the phone switches between them')
                : c.kind === 'ultra'
                  ? t('มุมกว้างพิเศษ ขอบภาพโค้ง', 'extra wide, curved edges')
                  : c.kind === 'tele'
                    ? t('ซูม', 'zoomed in')
                    : null;
    return note ? `${name} (${note})` : name;
  };

  const mac = onMac();
  /** no iPhone or other added camera is offered: explain how to add the iPhone */
  const onlyBuiltIn = !cameras.some((c) => c.kind === 'iphone' || c.kind === 'external');
  const hasDesk = cameras.some((c) => c.kind === 'desk');

  return (
    <div className="ns-camera">
      {problem ? (
        <p className="notice small" role="alert">
          {problemText(problem)}
        </p>
      ) : (
        <>
          <video ref={videoRef} playsInline muted autoPlay aria-label={t('ภาพจากกล้อง', 'Camera view')} />
          <p className="muted small">
            {t(
              'ให้เห็นกระดานครบทั้งสี่มุม ถือให้นิ่ง และถ่ายตรงจากด้านบน ภาพสดอยู่ในเบราว์เซอร์เท่านั้น',
              'Get all four corners of the board in view, hold still, and shoot from straight above. The live preview stays in your browser.',
            )}
          </p>
        </>
      )}
      {!problem && cameras.length > 1 && (
        <label className="ns-camera-pick small">
          <span>{t('กล้อง', 'Camera')}</span>
          <select value={active ?? ''} onChange={(e) => choose(e.target.value)} disabled={!ready || shooting}>
            {!cameras.some((c) => c.id === active) && <option value="">{t('กล้องที่ใช้อยู่', 'Current camera')}</option>}
            {cameras.map((c, i) => (
              <option key={c.id} value={c.id}>
                {nameOf(c, i)}
              </option>
            ))}
          </select>
        </label>
      )}
      {!problem && night && (
        <p className="muted small">
          {t(
            'โหมดกลางคืนเปิดอยู่: ถือให้นิ่งประมาณ 1 วินาทีตอนกดถ่าย',
            'Night mode is on: hold still for about one second when you take the photo.',
          )}
        </p>
      )}
      {!problem && ready && (
        <details className="ns-more small">
          <summary>{t('ตั้งค่ากล้อง', 'Camera settings')}</summary>
          {format && (
            <span className="muted mono">
              {t('ที่กล้องส่งอยู่', 'Camera is sending')}: {format}
            </span>
          )}
          {zoom && (
            <label className="ns-camera-pick">
              <span>{t('ซูม', 'Zoom')}</span>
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
              <label className="check">
                <input
                  type="checkbox"
                  checked={exposureOn}
                  onChange={(e) => switchExposure(e.target.checked)}
                  disabled={shooting}
                />
                <span>{t('ปรับแสงเอง', 'Adjust exposure')}</span>
              </label>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={night}
                onChange={(e) => switchNight(e.target.checked)}
                disabled={shooting}
              />
              <span>{t('โหมดกลางคืน', 'Night mode')}</span>
            </label>
          </div>
          {exposure && exposureOn && (
            <label className="ns-camera-pick">
              <span>{t('แสง', 'Light')}</span>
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
            <p className="muted">
              {t(
                `โหมดกลางคืนรวมภาพทุกเฟรมในเวลาราว 1 วินาที (สูงสุด ${NIGHT_MAX_FRAMES} เฟรม) แล้วปรับให้สว่างขึ้น ภาพในที่มืดจะเนียนและชัดขึ้น ถ้ากล้องขยับภาพจะเบลอ วางพิงของหรือใช้ขาตั้งดีที่สุด`,
                `Night mode combines the frames of about one second (at most ${NIGHT_MAX_FRAMES}) and brightens them, so dark pictures come out cleaner. If the camera moves, the picture blurs; resting the device on something is best.`,
              )}
            </p>
          )}
          {mac && onlyBuiltIn && (
            <p className="muted">
              {t(
                'บน Mac ใช้กล้อง iPhone ได้: เปิด Continuity Camera ในการตั้งค่าของ iPhone ใช้ Apple ID เดียวกับ Mac เปิด Wi-Fi และ Bluetooth แล้ววาง iPhone ไว้ใกล้ ๆ กล้อง iPhone จะขึ้นในรายการกล้องเอง',
                'On a Mac you can use the iPhone camera: turn on Continuity Camera in the iPhone settings, use the same Apple ID as the Mac, turn on Wi-Fi and Bluetooth, and keep the iPhone close. It then appears in the camera list by itself.',
              )}
            </p>
          )}
          {mac && !hasDesk && (
            <p className="muted">
              {t(
                'Desk View: เบราว์เซอร์นี้ไม่ส่ง Desk View มาเป็นกล้อง (Safari ส่งให้) หรือใช้วิธีนี้: เปิดแอป Desk View กด ⌘⇧4 แล้วกด Space กด Control ค้างไว้แล้วคลิกหน้าต่าง Desk View (รูปจะถูกคัดลอก) จากนั้นปิดกล้องแล้วกด ⌘V ในการ์ดนี้',
                'Desk View: this browser does not offer Desk View as a camera (Safari does). Or: open the Desk View app, press ⌘⇧4 then Space, hold Control and click the Desk View window (the picture is copied), then close the camera and press ⌘V on this card.',
              )}
            </p>
          )}
        </details>
      )}
      <div className="widget-controls">
        {!problem && (
          <button className="btn primary" onClick={snap} disabled={!ready || shooting}>
            {shooting
              ? t('กำลังถ่าย… ถือนิ่ง ๆ', 'Taking it… hold still')
              : ready
                ? t('ถ่ายรูป', 'Take the photo')
                : t('กำลังเปิดกล้อง…', 'Opening the camera…')}
          </button>
        )}
        {!problem && torch !== null && (
          <button
            className="btn"
            aria-pressed={torch}
            onClick={switchTorch}
            disabled={shooting}
            title={t('ไฟจะติดค้างจนกว่าจะปิดหรือปิดกล้อง', 'The light stays on until you switch it off or close the camera')}
          >
            {torch ? t('ปิดแฟลช', 'Flash off') : t('เปิดแฟลช', 'Flash on')}
          </button>
        )}
        <button className="btn" onClick={onClose} disabled={shooting}>
          {t('ปิดกล้อง', 'Close the camera')}
        </button>
      </div>
    </div>
  );
}
