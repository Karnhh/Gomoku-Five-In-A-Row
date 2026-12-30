// Cameras that are not there. A test says which ones a device has and what they can do; the page then
// asks the browser for them as usual and gets a drawn picture instead of a real one.
import type { Page } from '@playwright/test';

/** A camera that is not there. */
export interface FakeCamera {
  id: string;
  label: string;
  /** Which side of a phone it is on, where the browser says so. */
  facing?: 'environment' | 'user';
  /** What the picture is filled with, to tell the cameras apart. */
  color?: string;
  /** The browser refuses it with this error. */
  error?: string;
  /** What it can do beyond the standard set, as getCapabilities() reports it. */
  can?: Record<string, unknown>;
}

/** What happened to the cameras, for the test to read. */
interface Log {
  /** the cameras that are on */
  on: string[];
  /** every camera that was asked for, in order */
  asked: string[];
  /** the special settings asked for: zoom, torch, exposureCompensation */
  set: Record<string, unknown>[];
}

/** What the test and the page share. */
interface Fakes {
  cameras: FakeCamera[];
  denied: boolean;
  log: Log;
  /** A camera is unplugged, or an iPhone walks away. */
  unplug(id: string): void;
}

declare global {
  interface Window {
    fakes: Fakes;
  }
}

/** Gives the page these cameras. Call it before the page is opened. */
export async function giveCameras(page: Page, cameras: FakeCamera[]): Promise<void> {
  await page.addInitScript((given) => {
    const tracks = new Map<MediaStreamTrack, string>();
    const log: Log = { on: [], asked: [], set: [] };
    const update = () => {
      log.on = [...tracks].filter(([track]) => track.readyState === 'live').map(([, id]) => id);
    };
    const fakes: Fakes = {
      cameras: given,
      denied: false,
      log,
      unplug(id) {
        fakes.cameras = fakes.cameras.filter((camera) => camera.id !== id);
        for (const [track, of] of tracks) {
          if (of === id) {
            track.stop();
            track.dispatchEvent(new Event('ended')); // a page's own stop() says nothing, a lost camera does
          }
        }
        update();
        navigator.mediaDevices.dispatchEvent(new Event('devicechange'));
      },
    };
    window.fakes = fakes;

    // on the class: WebKit forgets what is put on navigator.mediaDevices itself
    const media = MediaDevices.prototype;
    media.enumerateDevices = () =>
      Promise.resolve(
        fakes.cameras.map(
          ({ id, label, facing }) =>
            ({
              kind: 'videoinput',
              deviceId: id,
              groupId: '',
              label,
              getCapabilities: () => ({ facingMode: facing ? [facing] : [] }),
            }) as unknown as MediaDeviceInfo,
        ),
      );
    media.getUserMedia = async (wish) => {
      const { deviceId, facingMode } = (wish?.video ?? {}) as { deviceId?: { exact: string }; facingMode?: object };
      const camera = deviceId
        ? fakes.cameras.find(({ id }) => id === deviceId.exact)
        : ((facingMode && fakes.cameras.find(({ facing }) => facing === 'environment')) ?? fakes.cameras[0]);
      log.asked.push(deviceId?.exact ?? 'any');
      if (fakes.denied) throw new DOMException('', 'NotAllowedError');
      if (!camera) throw new DOMException('', deviceId ? 'OverconstrainedError' : 'NotFoundError');
      if (camera.error) throw new DOMException('', camera.error);

      const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 480 });
      const pen = canvas.getContext('2d')!;
      const draw = () => {
        pen.fillStyle = camera.color ?? '#808080';
        pen.fillRect(0, 0, 640, 480);
      };
      draw();
      const stream = canvas.captureStream(30);
      const [track] = stream.getVideoTracks();
      const timer = setInterval(() => (track.readyState === 'live' ? draw() : clearInterval(timer)), 33);
      const stop = track.stop.bind(track);
      Object.assign(track, {
        stop: () => {
          stop();
          update();
        },
        getSettings: () => ({ width: 640, height: 480, frameRate: 30, deviceId: camera.id }),
        getCapabilities: () => camera.can ?? {},
        applyConstraints: ({ advanced = [] }: MediaTrackConstraints) => {
          log.set.push(...(advanced as Record<string, unknown>[]));
          return Promise.resolve();
        },
      });
      tracks.set(track, camera.id);
      update();
      return stream;
    };
  }, cameras);
}
