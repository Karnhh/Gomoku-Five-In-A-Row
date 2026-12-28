// The camera of components/CameraCapture.tsx: starts and stops it, keeps its settings and takes the photo.
import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { listCameras } from './cameraDevices.ts';
import type { Camera } from './cameraDevices.ts';
import { NO_CONTROLS, adjust, openCamera, setUp } from './cameraTrack.ts';
import type { CameraControls } from './cameraTrack.ts';
import { capturePhoto } from './capture.ts';
import { shutterFeedback } from './shutter.ts';

/** Only these preferences survive closing and reopening the camera in the same tab. */
const preferences = { device: null as string | null, exposure: false, night: false };

/** What a camera that was remembered or chosen fails with once it is gone (unplugged, an iPhone walked away). */
const GONE = ['OverconstrainedError', 'NotFoundError'];

/** The camera in the video element: this one, or the main back lens if there is no choice yet. */
function useRunningCamera(videoRef: RefObject<HTMLVideoElement | null>) {
  const trackRef = useRef<MediaStreamTrack | null>(null);
  /** the camera asked for; null = let the browser pick a back camera */
  const [wanted, setWanted] = useState<string | null>(preferences.device);
  /** the camera actually running */
  const [active, setActive] = useState<string | null>(null);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [ready, setReady] = useState(false);
  /** the name of the error, if the camera could not be started */
  const [problem, setProblem] = useState<string | null>(null);
  const [controls, setControls] = useState<CameraControls>(NO_CONTROLS);
  /** counts the cameras that went away while they ran */
  const [losses, setLosses] = useState(0);
  /** a camera the browser names but could not find: not to be chosen again without the person */
  const missing = useRef<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let isOver = false;
    const video = videoRef.current;

    function release() {
      trackRef.current = null;
      if (video && stream && video.srcObject === stream) video.srcObject = null;
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
    }

    /** Unplugged, out of reach or no longer allowed: the picture would stand still, so take whatever is left. */
    function startAgain() {
      if (isOver) return;
      preferences.device = null;
      setWanted(null);
      setLosses((n) => n + 1);
    }

    async function open() {
      const opened = await openCamera(wanted);
      if (isOver) {
        opened.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = opened;
      const [track] = opened.getVideoTracks();
      // Switching the camera off here does not cause this event.
      track.addEventListener('ended', startAgain);
      trackRef.current = track;
      if (video) {
        video.srcObject = opened;
        await video.play().catch(() => {});
      }
      if (isOver) return;
      const found = await setUp(track);
      if (isOver) return;
      setControls(found);
      setReady(true);
      if (found.exposure && preferences.exposure) void adjust(track, { exposureCompensation: 0 }).catch(() => {});
      await showCameras(track.getSettings().deviceId ?? wanted);
    }

    async function showCameras(running: string | null) {
      setActive(running);
      const found = await listCameras();
      if (isOver) return;
      setCameras(found);
      // first opening, no camera chosen yet: move from the browser's pick to the main back lens
      const main = found.find((camera) => camera.main);
      if (!wanted && main && main.id !== running && main.id !== missing.current) choose(main.id);
    }

    function fail(error: unknown) {
      if (isOver) return;
      release();
      setReady(false);
      preferences.device = null;
      const name = error instanceof Error ? error.name : 'Error';
      if (wanted && GONE.includes(name)) {
        missing.current = wanted;
        setWanted(null);
        return;
      }
      setActive(wanted);
      setProblem(name);
    }

    setReady(false);
    setProblem(null);
    setControls(NO_CONTROLS);
    open().catch(fail);
    return () => {
      isOver = true;
      release();
    };
  }, [videoRef, wanted, losses]);

  // a camera came or went (an iPhone nearby, a webcam plugged in): refresh the list
  useEffect(() => {
    if (!ready) return;
    let latest = 0;
    const refresh = async () => {
      const mine = ++latest;
      const found = await listCameras();
      if (mine === latest) setCameras(found);
    };
    navigator.mediaDevices.addEventListener?.('devicechange', refresh);
    return () => {
      latest++;
      navigator.mediaDevices.removeEventListener?.('devicechange', refresh);
    };
  }, [ready]);

  function choose(id: string) {
    preferences.device = id;
    setWanted(id);
  }

  const change = (some: Partial<CameraControls>) => setControls((all) => ({ ...all, ...some }));

  /** another one for every start of a camera */
  const session = `${wanted} ${losses}`;
  return { trackRef, session, active, cameras, ready, problem, controls, change, choose };
}

// Zoom and the flash light are offered only when the browser says the camera
// supports them. Two options are off until the person turns them on:
//   - exposure: brighter or darker than the camera's automatic choice (only
//     when the browser can change it);
//   - night mode: the photo is made from the frames of about one second,
//     averaged to remove noise and then brightened. Real long exposures are
//     not available to web pages in most browsers, so this is done in the page
//     and works everywhere; the camera must be held still.
export function useCamera(onPhoto: (photo: Blob) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { trackRef, session, controls, change, ...camera } = useRunningCamera(videoRef);
  const { zoom, exposure, torch, format } = controls;
  const isCapturing = useRef(false);
  const [exposureOn, setExposureOn] = useState(preferences.exposure);
  const [night, setNight] = useState(preferences.night);
  /** a night-mode photo is being made */
  const [shooting, setShooting] = useState(false);
  const [shotFailed, setShotFailed] = useState(false);
  useEffect(() => setShotFailed(false), [session]);

  /** Without an answer: the sliders follow the finger, whatever the camera makes of it. */
  const tryTo = (setting: Parameters<typeof adjust>[1]) => {
    if (trackRef.current) void adjust(trackRef.current, setting).catch(() => {});
  };

  function changeZoom(value: number) {
    if (!zoom) return;
    change({ zoom: { ...zoom, value } });
    tryTo({ zoom: value });
  }

  function changeExposure(value: number) {
    if (!exposure) return;
    change({ exposure: { ...exposure, value } });
    tryTo({ exposureCompensation: value });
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

  async function switchTorch() {
    const track = trackRef.current;
    if (!track) return;
    // the camera said it could, but if it cannot, hide the button
    const lit = await adjust(track, { torch: !torch }).then(
      () => !torch,
      () => null,
    );
    if (trackRef.current === track) change({ torch: lit });
  }

  async function snap() {
    const video = videoRef.current;
    const track = trackRef.current;
    if (!video || !track || !camera.ready || isCapturing.current) return;
    // A later device or an import card that was closed must not receive this photo.
    const isCurrent = () => videoRef.current === video && trackRef.current === track && track.readyState !== 'ended';
    shutterFeedback();
    isCapturing.current = true;
    setShotFailed(false);
    setShooting(night);
    const photo = await capturePhoto(video, night).catch(() => null);
    isCapturing.current = false;
    setShooting(false);
    if (!isCurrent()) return;
    if (photo) onPhoto(photo);
    else setShotFailed(true);
  }

  return {
    ...camera,
    videoRef,
    ...{ zoom, exposure, torch, format },
    ...{ exposureOn, night, shooting, shotFailed },
    ...{ changeZoom, changeExposure, switchExposure, switchNight, switchTorch, snap },
  };
}
