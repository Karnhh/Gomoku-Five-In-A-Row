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

/** Red, green, blue and alpha of a pixel on a canvas, one byte each. */
const CHANNELS = 4;
/** The highest value of a color. */
const WHITE = 255;
/** A pixel read as one number has red in its lowest byte, then green, blue and alpha, on every device with a browser. */
const RED_AND_BLUE = 0x00ff00ff;
const GREEN_AT = 8;
/** Two sums share a number of 32 bits: red below, blue from this bit on. */
const BLUE_AT = 16;
const LOWER_HALF = 0xffff;
/** How bright the eye sees red, green and blue. */
const LUMA = [0.299, 0.587, 0.114] as const;
/** The brightest pixels, as a part of all, that may turn white. */
const BRIGHTEST = 0.01;
/** More would amplify the noise as well. */
const MAX_GAIN = 3;

/** The pixels of a canvas as one number each. They are not copied. */
const pixelsOf = (rgba: Uint8ClampedArray): Uint32Array =>
  new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.length / CHANNELS);

/**
 * The accumulator holds one sum per color, never the entire sequence of frames. Frames are added while the camera's
 * picture runs on the same page, so red and blue are added in one step.
 */
export class NightExposure {
  // 30 × 255 fits in 16 bits per color, half the space of a float.
  static readonly maxFrames = 30;
  private readonly redAndBlue: Uint32Array;
  private readonly green: Uint16Array;
  private count = 0;

  constructor(pixels: number) {
    if (!Number.isSafeInteger(pixels) || pixels <= 0) throw new RangeError('Invalid image size');
    this.redAndBlue = new Uint32Array(pixels);
    this.green = new Uint16Array(pixels);
  }

  /** How many frames have been added. */
  get frames(): number {
    return this.count;
  }

  /** Throws if a frame has another size than the first. */
  private checkSize(rgba: Uint8ClampedArray): void {
    if (rgba.length !== this.green.length * CHANNELS) throw new RangeError('Frame size changed');
  }

  /** Adds one frame, given as the pixels of a canvas. */
  add(rgba: Uint8ClampedArray): void {
    this.checkSize(rgba);
    if (this.count >= NightExposure.maxFrames) throw new RangeError('Too many frames');
    const { redAndBlue, green } = this;
    const pixels = pixelsOf(rgba);
    for (let i = 0; i < pixels.length; i++) {
      const pixel = pixels[i];
      redAndBlue[i] += pixel & RED_AND_BLUE;
      green[i] += (pixel >>> GREEN_AT) & WHITE;
    }
    this.count++;
  }

  /** How many pixels have each brightness. */
  private histogram(): Uint32Array {
    const { redAndBlue, green, count } = this;
    const [redPart, greenPart, bluePart] = LUMA;
    const histogram = new Uint32Array(WHITE + 1);
    for (let i = 0; i < green.length; i++) {
      const both = redAndBlue[i];
      const luma = redPart * (both & LOWER_HALF) + greenPart * green[i] + bluePart * (both >>> BLUE_AT);
      histogram[Math.min(WHITE, Math.floor(luma / count))]++;
    }
    return histogram;
  }

  /** Brightens the top percentile to white, within limits. */
  private gain(): number {
    const histogram = this.histogram();
    const enough = this.green.length * BRIGHTEST;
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
    // what each possible sum becomes, rounded and cut off at white like every color of a canvas
    const shown = Uint8ClampedArray.from({ length: this.count * WHITE + 1 }, (_, sum) => sum * gain);
    const { redAndBlue, green } = this;
    for (let i = 0, at = 0; i < green.length; i++, at += CHANNELS) {
      const both = redAndBlue[i];
      rgba[at] = shown[both & LOWER_HALF];
      rgba[at + 1] = shown[green[i]];
      rgba[at + 2] = shown[both >>> BLUE_AT];
      rgba[at + 3] = WHITE;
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
