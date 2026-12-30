// One camera from its start to its stop, in the video element of the camera view.
import { listCameras } from './cameraDevices.ts';
import type { Camera } from './cameraDevices.ts';
import { adjust, openCamera, setUp } from './cameraTrack.ts';
import type { CameraControls } from './cameraTrack.ts';

/** What the page hears of the camera, in this order, unless it fails. */
interface Listener {
  onReady: (controls: CameraControls) => void;
  /** the id of the camera that runs, which can be another one than the one asked for */
  onRunning: (id: string | null) => void;
  onCameras: (cameras: Camera[], running: string | null) => void;
  /** Unplugged, out of reach or no longer allowed: the picture would stand still. */
  onLost: () => void;
  /** with the name of the browser's error */
  onFail: (name: string) => void;
}

/** Switches the camera off. */
const stopAll = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop());

/** Starts a camera, tells the page about it and stops it again. It is used once. */
export class CameraSession {
  private readonly video: HTMLVideoElement | null;
  private readonly wanted: string | null;
  private readonly listener: Listener;
  private stream: MediaStream | null = null;
  private currentTrack: MediaStreamTrack | null = null;
  private isOver = false;

  /** `wanted` is the id of a camera, or null for a back camera that the browser picks. */
  constructor(video: HTMLVideoElement | null, wanted: string | null, listener: Listener) {
    this.video = video;
    this.wanted = wanted;
    this.listener = listener;
  }

  /** Null while no camera runs. */
  get track(): MediaStreamTrack | null {
    return this.currentTrack;
  }

  /** Switches the camera on; the listener hears how it goes. */
  start(): void {
    this.open().catch((error: unknown) => {
      if (this.isOver) return;
      this.release();
      this.listener.onFail(error instanceof Error ? error.name : 'Error');
    });
  }

  /** The page hears nothing more. */
  stop(): void {
    this.isOver = true;
    this.release();
  }

  /** Without an answer: the sliders follow the finger, whatever the camera makes of it. */
  tryTo(setting: Parameters<typeof adjust>[1]): void {
    if (this.currentTrack) void adjust(this.currentTrack, setting).catch(() => {});
  }

  /** The start in its order: the camera, its picture, then what the page hears. */
  private async open(): Promise<void> {
    const stream = await openCamera(this.wanted);
    if (this.isOver) {
      stopAll(stream);
      return;
    }
    this.stream = stream;
    const [track] = stream.getVideoTracks();
    // Stopping the camera from here does not cause this event.
    track.addEventListener('ended', () => {
      if (!this.isOver) this.listener.onLost();
    });
    this.currentTrack = track;
    await this.show(stream);
    if (!this.isOver) await this.introduce(track);
  }

  /** Plays the camera in the video element. A browser may refuse to start by itself; the picture then stands still. */
  private async show(stream: MediaStream): Promise<void> {
    if (!this.video) return;
    this.video.srcObject = stream;
    await this.video.play().catch(() => {});
  }

  /** Tells the page what the camera can do and which others there are. */
  private async introduce(track: MediaStreamTrack): Promise<void> {
    const controls = await setUp(track);
    if (this.isOver) return;
    this.listener.onReady(controls);
    const running = track.getSettings().deviceId ?? this.wanted;
    this.listener.onRunning(running);
    const cameras = await listCameras();
    if (!this.isOver) this.listener.onCameras(cameras, running);
  }

  /** Switches the camera off, and leaves the video element to whoever has it by now. */
  private release(): void {
    this.currentTrack = null;
    if (this.video && this.stream && this.video.srcObject === this.stream) this.video.srcObject = null;
    stopAll(this.stream);
    this.stream = null;
  }
}
