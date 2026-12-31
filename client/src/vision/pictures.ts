// Prepares a picture for sending: small enough to upload quickly, large enough to see the stones.
import type { Corners, Point } from '@gomoku/ai/neuro-symbolic';
import { SIZE } from '@gomoku/shared/rules';

/** Longest side of the pictures sent. */
const MAX_SIDE = 1280;
/** Good enough for the model, and quick to send. */
const JPEG_QUALITY = 0.9;
/** The model gives positions in thousandths of the picture's sides. */
const POINT_SCALE = 1000;

/** In pixels. */
interface Size {
  width: number;
  height: number;
}

/** Part of a picture, in its own pixels. */
interface Part extends Size {
  left: number;
  top: number;
}

/** A picture ready to send: a JPEG data URL, and its size in pixels (to draw over it). */
export interface Picture extends Size {
  image: string;
}

/** Upload and night mode share the same pixel budget. Keep the aspect ratio and never upscale. */
export function pictureSize(width: number, height: number): Size {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Where a point the model gave is in a picture of this size. */
export const pointIn = ({ width, height }: Size, [y, x]: Point): { x: number; y: number } => ({
  x: (x / POINT_SCALE) * width,
  y: (y / POINT_SCALE) * height,
});

/** The picture in a file. Fails if the file holds none. */
async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('not an image'));
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The size of the picture itself, not of its place on the page. */
const sizeOf = ({ naturalWidth, naturalHeight }: HTMLImageElement): Size => ({
  width: naturalWidth,
  height: naturalHeight,
});

/** Draw part of an image into a JPEG no larger than MAX_SIDE. */
function toJpeg(image: HTMLImageElement, part: Part): Picture {
  const { width, height } = pictureSize(part.width, part.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.drawImage(image, part.left, part.top, part.width, part.height, 0, 0, width, height);
  return { image: canvas.toDataURL('image/jpeg', JPEG_QUALITY), width, height };
}

/** The whole picture, shrunk to MAX_SIDE. */
export async function preparePicture(file: Blob): Promise<Picture> {
  const image = await loadImage(file);
  return toJpeg(image, { left: 0, top: 0, ...sizeOf(image) });
}

/** The smallest part that holds the corners of the grid, with a margin of about one square so edge stones stay whole. */
function boardPart(size: Size, { topLeft, topRight, bottomRight, bottomLeft }: Corners): Part {
  const points = [topLeft, topRight, bottomRight, bottomLeft].map((corner) => pointIn(size, corner));
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const margin = Math.max(right - left, bottom - top) / (SIZE - 1);
  const [x0, y0] = [Math.max(0, left - margin), Math.max(0, top - margin)];
  const [x1, y1] = [Math.min(size.width, right + margin), Math.min(size.height, bottom + margin)];
  return { left: x0, top: y0, width: Math.max(1, x1 - x0), height: Math.max(1, y1 - y0) };
}

/**
 * The same picture cut down to the board, using the grid corners found by an
 * earlier reading. It is cut from the original file, so the board gets more
 * pixels than in the first picture: that is what helps the model see each point.
 */
export async function cropToBoard(file: Blob, corners: Corners): Promise<Picture> {
  const image = await loadImage(file);
  return toJpeg(image, boardPart(sizeOf(image), corners));
}
