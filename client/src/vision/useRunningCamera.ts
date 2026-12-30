// Which camera runs, which others there are, and what can be changed.
import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { listCameras } from './cameraDevices.ts';
import type { Camera } from './cameraDevices.ts';
import { CameraSession } from './cameraSession.ts';
import { NO_CONTROLS } from './cameraTrack.ts';
import type { CameraControls } from './cameraTrack.ts';
import { preferences } from './cameraPreferences.ts';

/** What a camera that was remembered or chosen fails with once it is gone (unplugged, an iPhone walked away). */
const GONE = ['OverconstrainedError', 'NotFoundError'];

/** The cameras to choose from. The list is read again when one comes or goes (an iPhone nearby, a webcam). */
function useCameraList(isReady: boolean) {
  const [cameras, setCameras] = useState<Camera[]>([]);
  useEffect(() => {
    if (!isReady) return;
    let latest = 0;
    const refresh = () => {
      const mine = ++latest;
      void listCameras().then((found) => {
        if (mine === latest) setCameras(found);
      });
    };
    navigator.mediaDevices.addEventListener?.('devicechange', refresh);
    return () => {
      latest++;
      navigator.mediaDevices.removeEventListener?.('devicechange', refresh);
    };
  }, [isReady]);
  return [cameras, setCameras] as const;
}

/** The camera in the video element: the chosen one, or the main back lens if there is no choice yet. */
export function useRunningCamera(videoRef: RefObject<HTMLVideoElement | null>) {
  const session = useRef<CameraSession | null>(null);
  /** the camera asked for; null = let the browser pick a back camera */
  const [wanted, setWanted] = useState<string | null>(preferences.device);
  /** the camera actually running */
  const [active, setActive] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [cameras, setCameras] = useCameraList(ready);
  /** the name of the error, if the camera could not be started */
  const [problem, setProblem] = useState<string | null>(null);
  const [controls, setControls] = useState<CameraControls>(NO_CONTROLS);
  /** counts the cameras that went away while they ran */
  const [losses, setLosses] = useState(0);
  /** a camera the browser names but could not find: not to be chosen again without the person */
  const missing = useRef<string | null>(null);

  function choose(id: string) {
    preferences.device = id;
    setWanted(id);
  }

  useEffect(() => {
    setReady(false);
    setProblem(null);
    setControls(NO_CONTROLS);
    const started = new CameraSession(videoRef.current, wanted, {
      onReady(found) {
        setControls(found);
        setReady(true);
        if (found.exposure && preferences.exposure) started.tryTo({ exposureCompensation: 0 });
      },
      onRunning: setActive,
      onCameras(found, running) {
        setCameras(found);
        // first opening, no camera chosen yet: move from the browser's pick to the main back lens
        const main = found.find((camera) => camera.main);
        if (!wanted && main && main.id !== running && main.id !== missing.current) choose(main.id);
      },
      onLost() {
        // take whatever is left
        preferences.device = null;
        setWanted(null);
        setLosses((count) => count + 1);
      },
      onFail(name) {
        setReady(false);
        preferences.device = null;
        if (wanted && GONE.includes(name)) {
          missing.current = wanted;
          setWanted(null);
          return;
        }
        setActive(wanted);
        setProblem(name);
      },
    });
    session.current = started;
    started.start();
    return () => started.stop();
  }, [videoRef, wanted, losses, setCameras]);

  const change = (some: Partial<CameraControls>) => setControls((all) => ({ ...all, ...some }));

  return {
    session,
    /** another one for every start of a camera */
    startId: `${wanted} ${losses}`,
    active,
    cameras,
    ready,
    problem,
    controls,
    change,
    choose,
  };
}
