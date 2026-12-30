// The camera of components/CameraCapture.tsx: its settings and the photo.
import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { preferences } from './cameraPreferences.ts';
import type { CameraSession } from './cameraSession.ts';
import { adjust } from './cameraTrack.ts';
import { capturePhoto } from './capture.ts';
import { shutterFeedback } from './shutter.ts';
import { useRunningCamera } from './useRunningCamera.ts';

/** What a photo is taken with. `startId` is another one for every start of a camera. */
interface Shutter {
  videoRef: RefObject<HTMLVideoElement | null>;
  session: RefObject<CameraSession | null>;
  startId: string;
  ready: boolean;
  night: boolean;
  onPhoto: (photo: Blob) => void;
}

/** Takes one photo at a time. */
function useShutter({ videoRef, session, startId, ready, night, onPhoto }: Shutter) {
  const isCapturing = useRef(false);
  /** a night-mode photo is being made */
  const [shooting, setShooting] = useState(false);
  const [shotFailed, setShotFailed] = useState(false);
  useEffect(() => setShotFailed(false), [startId]);

  async function snap() {
    const video = videoRef.current;
    const track = session.current?.track;
    if (!video || !track || !ready || isCapturing.current) return;
    // A later device or an import card that was closed must not receive this photo.
    const isCurrent = () =>
      videoRef.current === video && session.current?.track === track && track.readyState !== 'ended';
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

  return { shooting, shotFailed, snap };
}

/**
 * Zoom and the flash light are offered only when the browser says the camera
 * supports them. Two options are off until the person turns them on:
 *   - exposure: brighter or darker than the camera's automatic choice (only
 *     when the browser can change it);
 *   - night mode: the photo is made from the frames of about one second,
 *     averaged to remove noise and then brightened. Real long exposures are
 *     not available to web pages in most browsers, so this is done in the page
 *     and works everywhere; the camera must be held still.
 */
export function useCamera(onPhoto: (photo: Blob) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { session, startId, controls, change, ...camera } = useRunningCamera(videoRef);
  const { zoom, exposure, torch } = controls;
  const [exposureOn, setExposureOn] = useState(preferences.exposure);
  const [night, setNight] = useState(preferences.night);
  const shutter = useShutter({ videoRef, session, startId, ready: camera.ready, night, onPhoto });

  function changeZoom(value: number) {
    if (!zoom) return;
    change({ zoom: { ...zoom, value } });
    session.current?.tryTo({ zoom: value });
  }

  function changeExposure(value: number) {
    if (!exposure) return;
    change({ exposure: { ...exposure, value } });
    session.current?.tryTo({ exposureCompensation: value });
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
    const track = session.current?.track;
    if (!track) return;
    // the camera said it could, but if it cannot, hide the button
    const lit = await adjust(track, { torch: !torch }).then(
      () => !torch,
      () => null,
    );
    if (session.current?.track === track) change({ torch: lit });
  }

  return {
    ...camera,
    ...controls,
    ...shutter,
    videoRef,
    exposureOn,
    night,
    changeZoom,
    changeExposure,
    switchExposure,
    switchNight,
    switchTorch,
  };
}
