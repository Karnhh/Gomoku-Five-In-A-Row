// Takes one photo from the running camera, also from the frames of a whole second (night mode).
import { pictureSize } from './api.ts';

/** A regular photo preserves every pixel so the original can be cropped later. */
export async function capturePhoto(video: HTMLVideoElement, night: boolean): Promise<Blob> {
  const { videoWidth, videoHeight, srcObject } = video;
  if (!videoWidth || !videoHeight) throw new Error('Missing video frame');
  const canvas = document.createElement('canvas');
  const { width, height } = night ? pictureSize(videoWidth, videoHeight) : { width: videoWidth, height: videoHeight };
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: night });
  if (!ctx) throw new Error('Canvas unavailable');
  if (night) await nightShot(video, ctx, srcObject);
  else ctx.drawImage(video, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((photo) => (photo ? resolve(photo) : reject(new Error('Photo encoding failed'))), 'image/jpeg', 0.92),
  );
}

/** The next new frame of the video (or a short wait where the browser cannot tell). */
function nextFrame(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (handle !== undefined) video.cancelVideoFrameCallback?.(handle);
      resolve();
    }, 120);
    let handle: number | undefined;
    if ('requestVideoFrameCallback' in video)
      handle = video.requestVideoFrameCallback(() => {
        clearTimeout(timer);
        resolve();
      });
  });
}

/** Time budget for a night shot. */
const NIGHT_MS = 1000;
/** The accumulator holds one sum per channel, never the entire sequence of frames. */
export class NightExposure {
  // 30 × 255 fits in 16 bits per channel, half the space of a float.
  static readonly maxFrames = 30;
  private readonly sum: Uint16Array;
  private count = 0;

  constructor(pixels: number) {
    if (!Number.isSafeInteger(pixels) || pixels <= 0) throw new RangeError('Invalid image size');
    this.sum = new Uint16Array(pixels * 3);
  }

  get frames(): number {
    return this.count;
  }

  private checkSize(rgba: Uint8ClampedArray): void {
    if (rgba.length * 3 !== this.sum.length * 4) throw new RangeError('Frame size changed');
  }

  add(rgba: Uint8ClampedArray): void {
    this.checkSize(rgba);
    if (this.count >= NightExposure.maxFrames) throw new RangeError('Too many frames');
    const sum = this.sum;
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      sum[j] += rgba[i];
      sum[j + 1] += rgba[i + 1];
      sum[j + 2] += rgba[i + 2];
    }
    this.count++;
  }

  /** Brighten the top percentile to white. Cap the gain at 3× to avoid amplifying noise. */
  private gain(): number {
    const { sum, count } = this;
    const histogram = new Uint32Array(256);
    for (let j = 0; j < sum.length; j += 3) {
      const y = (0.299 * sum[j] + 0.587 * sum[j + 1] + 0.114 * sum[j + 2]) / count;
      histogram[Math.min(255, Math.floor(y))]++;
    }
    let seen = 0;
    for (let v = 255; v > 0; v--) {
      seen += histogram[v];
      if (seen >= (sum.length / 3) * 0.01) return Math.min(3, 255 / v);
    }
    return 3;
  }

  render(rgba: Uint8ClampedArray): void {
    this.checkSize(rgba);
    if (!this.count) throw new Error('No frames to average');
    const gain = this.gain() / this.count;
    const sum = this.sum;
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      rgba[i] = sum[j] * gain;
      rgba[i + 1] = sum[j + 1] * gain;
      rgba[i + 2] = sum[j + 2] * gain;
      rgba[i + 3] = 255;
    }
  }
}

/** Space samples over one second, even on high frame rate cameras. */
async function nightShot(
  video: HTMLVideoElement,
  ctx: CanvasRenderingContext2D,
  stream: HTMLVideoElement['srcObject'],
): Promise<void> {
  const { width: w, height: h } = ctx.canvas;
  const exposure = new NightExposure(w * h);
  const start = performance.now();
  const gap = NIGHT_MS / NightExposure.maxFrames;
  let last = -Infinity;
  while (exposure.frames < NightExposure.maxFrames && (exposure.frames === 0 || performance.now() - start < NIGHT_MS)) {
    await nextFrame(video);
    if (video.srcObject !== stream || !video.videoWidth) throw new Error('Video changed during photo');
    const now = performance.now();
    if (now - last < gap * 0.8) continue; // at high frame rates, spread the frames over the whole second
    last = now;
    ctx.drawImage(video, 0, 0, w, h);
    exposure.add(ctx.getImageData(0, 0, w, h).data);
  }
  const out = ctx.createImageData(w, h);
  exposure.render(out.data);
  ctx.putImageData(out, 0, 0);
}
