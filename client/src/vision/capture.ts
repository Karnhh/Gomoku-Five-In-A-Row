// Takes one photo from the running camera, also from the frames of a whole second (night mode).
import { SECOND_MS } from '@gomoku/shared/time';
import { pictureSize } from './pictures.ts';

/** Nearly the best (1): the photo may still be cut down and made into a JPEG once more. */
const JPEG_QUALITY = 0.92;

/** A regular photo preserves every pixel so the original can be cropped later. */
export async function capturePhoto(video: HTMLVideoElement, night: boolean): Promise<Blob> {
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight) throw new Error('Missing video frame');
  const canvas = document.createElement('canvas');
  const { width, height } = night ? pictureSize(videoWidth, videoHeight) : { width: videoWidth, height: videoHeight };
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: night });
  if (!context) throw new Error('Canvas unavailable');
  if (night) await nightShot(video, context);
  else context.drawImage(video, 0, 0);
  return encode(canvas);
}

/** The canvas as a JPEG. */
const encode = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (photo) => (photo ? resolve(photo) : reject(new Error('Photo encoding failed'))),
      'image/jpeg',
      JPEG_QUALITY,
    );
  });

/** How long to wait for a frame where the browser cannot tell when one comes, or none does. */
const FRAME_WAIT_MS = 120;

/** The next new frame of the video. */
function nextFrame(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    let handle: number | undefined;
    const timer = setTimeout(() => {
      if (handle !== undefined) video.cancelVideoFrameCallback?.(handle);
      resolve();
    }, FRAME_WAIT_MS);
    if ('requestVideoFrameCallback' in video) {
      handle = video.requestVideoFrameCallback(() => {
        clearTimeout(timer);
        resolve();
      });
    }
  });
}

/** Red, green, blue and alpha of a pixel on a canvas; the alpha is not added up. */
const CHANNELS = 4;
const COLORS = 3;
/** The highest value of a color. */
const WHITE = 255;
/** How bright the eye sees red, green and blue. */
const LUMA = [0.299, 0.587, 0.114] as const;
/** The brightest pixels, as a part of all, that may turn white. */
const BRIGHTEST = 0.01;
/** More would amplify the noise as well. */
const MAX_GAIN = 3;

/** The accumulator holds one sum per channel, never the entire sequence of frames. */
export class NightExposure {
  // 30 × 255 fits in 16 bits per channel, half the space of a float.
  static readonly maxFrames = 30;
  private readonly sum: Uint16Array;
  private count = 0;

  constructor(pixels: number) {
    if (!Number.isSafeInteger(pixels) || pixels <= 0) throw new RangeError('Invalid image size');
    this.sum = new Uint16Array(pixels * COLORS);
  }

  /** How many frames have been added. */
  get frames(): number {
    return this.count;
  }

  /** Throws if a frame has another size than the first. */
  private checkSize(rgba: Uint8ClampedArray): void {
    if (rgba.length * COLORS !== this.sum.length * CHANNELS) throw new RangeError('Frame size changed');
  }

  /** Adds one frame, given as the pixels of a canvas. */
  add(rgba: Uint8ClampedArray): void {
    this.checkSize(rgba);
    if (this.count >= NightExposure.maxFrames) throw new RangeError('Too many frames');
    const sum = this.sum;
    for (let i = 0, j = 0; i < rgba.length; i += CHANNELS, j += COLORS) {
      sum[j] += rgba[i];
      sum[j + 1] += rgba[i + 1];
      sum[j + 2] += rgba[i + 2];
    }
    this.count++;
  }

  /** How many pixels have each brightness. */
  private histogram(): Uint32Array {
    const { sum, count } = this;
    const [red, green, blue] = LUMA;
    const histogram = new Uint32Array(WHITE + 1);
    for (let j = 0; j < sum.length; j += COLORS) {
      const luma = (red * sum[j] + green * sum[j + 1] + blue * sum[j + 2]) / count;
      histogram[Math.min(WHITE, Math.floor(luma))]++;
    }
    return histogram;
  }

  /** Brightens the top percentile to white, within limits. */
  private gain(): number {
    const histogram = this.histogram();
    const enough = (this.sum.length / COLORS) * BRIGHTEST;
    let seen = 0;
    for (let level = WHITE; level > 0; level--) {
      seen += histogram[level];
      if (seen >= enough) return Math.min(MAX_GAIN, WHITE / level);
    }
    return MAX_GAIN;
  }

  /** Writes the brightened average of all frames into the pixels of a canvas. */
  render(rgba: Uint8ClampedArray): void {
    this.checkSize(rgba);
    if (!this.count) throw new Error('No frames to average');
    const gain = this.gain() / this.count;
    const sum = this.sum;
    for (let i = 0, j = 0; i < rgba.length; i += CHANNELS, j += COLORS) {
      rgba[i] = sum[j] * gain;
      rgba[i + 1] = sum[j + 1] * gain;
      rgba[i + 2] = sum[j + 2] * gain;
      rgba[i + 3] = WHITE;
    }
  }
}

/** Time budget for a night shot. */
const NIGHT_MS = SECOND_MS;
/** Between two frames that are used; no camera is quite regular, so a little less counts as well. */
const FRAME_GAP_MS = (NIGHT_MS / NightExposure.maxFrames) * 0.8;

/** Space samples over one second, even on high frame rate cameras. */
async function nightShot(video: HTMLVideoElement, context: CanvasRenderingContext2D): Promise<void> {
  const { width, height } = context.canvas;
  const stream = video.srcObject;
  const exposure = new NightExposure(width * height);
  const start = performance.now();
  let last = -Infinity;
  const wantsMore = () => exposure.frames === 0 || performance.now() - start < NIGHT_MS;
  while (exposure.frames < NightExposure.maxFrames && wantsMore()) {
    await nextFrame(video);
    if (video.srcObject !== stream || !video.videoWidth) throw new Error('Video changed during photo');
    const now = performance.now();
    if (now - last < FRAME_GAP_MS) continue;
    last = now;
    context.drawImage(video, 0, 0, width, height);
    exposure.add(context.getImageData(0, 0, width, height).data);
  }
  const photo = context.createImageData(width, height);
  exposure.render(photo.data);
  context.putImageData(photo, 0, 0);
}
