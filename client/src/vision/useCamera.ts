// The camera of components/CameraCapture.tsx: starts and stops it, keeps its settings and takes the photo.
import { useEffect, useRef, useState } from 'react';
import { bestFormat, listCameras } from './cameraDevices.ts';
import type { Camera, ExtraCapabilities } from './cameraDevices.ts';
import { capturePhoto } from './capture.ts';
import { shutterFeedback } from './shutter.ts';

interface Range {
  min: number;
  max: number;
  step: number;
  value: number;
}

/** Only these preferences survive closing and reopening the camera in the same tab. */
const preferences = { device: null as string | null, exposure: false, night: false };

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
export function useCamera(onPhoto: (photo: Blob) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const capturing = useRef(false);
  /** the camera asked for; null = let the browser pick a back camera */
  const [wanted, setWanted] = useState<string | null>(preferences.device);
  /** the camera actually running */
  const [active, setActive] = useState<string | null>(null);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** null when this camera cannot zoom */
  const [zoom, setZoom] = useState<Range | null>(null);
  /** null when the browser cannot change this camera's exposure */
  const [exposure, setExposure] = useState<Range | null>(null);
  const [exposureOn, setExposureOn] = useState(preferences.exposure);
  const [night, setNight] = useState(preferences.night);
  /** a night-mode photo is being made */
  const [shooting, setShooting] = useState(false);
  const [shotFailed, setShotFailed] = useState(false);
  /** what the camera is delivering, e.g. "1920×1080 · 60 fps" */
  const [format, setFormat] = useState<string | null>(null);
  /** null when this camera has no light the browser can switch */
  const [torch, setTorch] = useState<boolean | null>(null);
  /** counts the cameras that went away while they ran */
  const [losses, setLosses] = useState(0);
  /** a camera the browser names but could not find: not to be chosen again without the person */
  const missing = useRef<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    const el = videoRef.current;
    function release() {
      trackRef.current = null;
      if (el && stream && el.srcObject === stream) el.srcObject = null;
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
    }
    setReady(false);
    setProblem(null);
    setShotFailed(false);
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
        // Unplugged, out of reach or no longer allowed: the picture would stand still, so start again with
        // whatever camera is left. (Switching it off here does not cause this event.)
        track?.addEventListener('ended', () => {
          if (cancelled) return;
          preferences.device = null;
          setWanted(null);
          setLosses((n) => n + 1);
        });
        trackRef.current = track ?? null;
        if (el) {
          el.srcObject = s;
          await el.play().catch(() => {});
        }
        if (cancelled) return;
        const caps = (track?.getCapabilities?.() ?? {}) as ExtraCapabilities;
        if (track) await bestFormat(track, caps);
        if (cancelled) return;
        const settings = (track?.getSettings() ?? {}) as MediaTrackSettings & { zoom?: number };
        const { width, height, frameRate } = settings;
        if (width && height) setFormat(`${width}×${height}${frameRate ? ` · ${Math.round(frameRate)} fps` : ''}`);
        setReady(true);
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
          if (preferences.exposure)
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
        if (!wanted && main && main.id !== running && main.id !== missing.current) choose(main.id);
      })
      .catch((e: DOMException) => {
        if (cancelled) return;
        release();
        setReady(false);
        // a remembered camera that is gone (unplugged, an iPhone walked away): fall back to the default one
        preferences.device = null;
        if (wanted && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
          missing.current = wanted;
          setWanted(null);
          return;
        }
        setActive(wanted);
        setProblem(e.name);
      });
    return () => {
      cancelled = true;
      release();
    };
  }, [wanted, losses]);

  // a camera came or went (an iPhone nearby, a webcam plugged in): refresh the list
  useEffect(() => {
    if (!ready) return;
    let generation = 0;
    const refresh = async () => {
      const current = ++generation;
      const found = await listCameras();
      if (current === generation) setCameras(found);
    };
    navigator.mediaDevices.addEventListener?.('devicechange', refresh);
    return () => {
      generation++;
      navigator.mediaDevices.removeEventListener?.('devicechange', refresh);
    };
  }, [ready]);

  function choose(id: string) {
    preferences.device = id;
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
    preferences.exposure = on;
    setExposureOn(on);
    if (!on) changeExposure(0); // back to the camera's own choice
  }

  function switchNight(on: boolean) {
    preferences.night = on;
    setNight(on);
  }

  function switchTorch() {
    const next = !torch;
    const track = trackRef.current;
    const update = (value: boolean | null) => {
      if (trackRef.current === track) setTorch(value);
    };
    track
      ?.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
      .then(() => update(next))
      .catch(() => update(null)); // the camera said it could, but it cannot: hide the button
  }

  async function snap() {
    const video = videoRef.current;
    const track = trackRef.current;
    if (!video || !track || !ready || capturing.current) return;
    const current = () => videoRef.current === video && trackRef.current === track && track.readyState !== 'ended';
    shutterFeedback();
    capturing.current = true;
    setShotFailed(false);
    if (night) setShooting(true);
    let photo: Blob;
    try {
      photo = await capturePhoto(video, night);
    } catch {
      if (current()) setShotFailed(true);
      return;
    } finally {
      capturing.current = false;
      if (night) setShooting(false);
    }
    // A later device or an import card that was closed must not receive this photo.
    if (current()) onPhoto(photo);
  }

  return {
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
  };
}
