// Browser side of "read a board from a picture": prepare the picture and call
// the server. The neuro-symbolic logic itself is in ai/neuro-symbolic and runs
// on the server, where the API key is.
import type { BoardFromPicture, Corners } from '@gomoku/ai/neuro-symbolic';
import { API } from '../online/api.ts';

/** What the server says about reading pictures, or 'unreachable' if it did not answer. */
export type VisionStatus = 'gemini' | 'mock' | 'off' | 'unreachable';

async function askServer(): Promise<VisionStatus> {
  try {
    const res = await fetch(`${API}/api/health`, { cache: 'no-store' });
    const data = await res.json();
    return data.vision === 'gemini' || data.vision === 'mock' ? data.vision : 'off';
  } catch {
    return 'unreachable';
  }
}

/** The server's answer once it has come, kept in memory for the rest of the visit (never stored). */
let known: VisionStatus | null = null;
let asking: Promise<VisionStatus> | null = null;

/**
 * Is reading pictures available on the server? Asked once per visit (the app asks as soon
 * as it starts, so the answer is usually here before the "Next move" page opens); a server
 * that did not answer is asked again next time.
 */
export function visionStatus(): Promise<VisionStatus> {
  if (known) return Promise.resolve(known);
  asking ??= askServer().then((s) => {
    asking = null;
    if (s !== 'unreachable') known = s;
    return s;
  });
  return asking;
}

/** The answer if it is already known, without asking. */
export function knownVisionStatus(): VisionStatus | null {
  return known;
}

/** Longest side of the pictures sent: enough to see the stones, small enough to upload quickly. */
const MAX_SIDE = 1280;

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('not an image'));
    };
    img.src = url;
  });
}

/** A picture ready to send: a JPEG data URL, and its size in pixels (to draw over it). */
export interface Picture {
  image: string;
  width: number;
  height: number;
}

/** Draw part of an image (sx, sy, sw, sh, in its own pixels) into a JPEG no larger than MAX_SIDE. */
function toJpeg(img: HTMLImageElement, sx: number, sy: number, sw: number, sh: number): Picture {
  const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const width = Math.max(1, Math.round(sw * scale));
  const height = Math.max(1, Math.round(sh * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
  return { image: canvas.toDataURL('image/jpeg', 0.9), width, height };
}

/** The whole picture, shrunk to MAX_SIDE. */
export async function preparePicture(file: Blob): Promise<Picture> {
  const img = await loadImage(file);
  return toJpeg(img, 0, 0, img.naturalWidth, img.naturalHeight);
}

/**
 * The same picture cut down to the board, using the grid corners found by an
 * earlier reading, with a margin of about one square so edge stones stay whole.
 * It is cut from the original file, so the board gets more pixels than in the
 * first picture: that is what helps the model see each point.
 */
export async function cropToBoard(file: Blob, corners: Corners): Promise<Picture> {
  const img = await loadImage(file);
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  const pts = [corners.topLeft, corners.topRight, corners.bottomRight, corners.bottomLeft];
  const xs = pts.map(([, x]) => (x / 1000) * W);
  const ys = pts.map(([y]) => (y / 1000) * H);
  const margin = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 14;
  const x0 = Math.max(0, Math.min(...xs) - margin);
  const y0 = Math.max(0, Math.min(...ys) - margin);
  const x1 = Math.min(W, Math.max(...xs) + margin);
  const y1 = Math.min(H, Math.max(...ys) + margin);
  return toJpeg(img, x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
}

/** A failed reading: the HTTP status (0 = the server could not be reached) and the server's message. */
export class VisionError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * Send a picture to the server to be read. `previous`: the board from an
 * earlier reading of the same position, to compare with.
 */
export async function readBoardFromPicture(image: string, previous: number[] | null = null): Promise<BoardFromPicture> {
  let res: Response;
  try {
    res = await fetch(`${API}/api/vision/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image, previous }),
    });
  } catch {
    throw new VisionError(0, 'network');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new VisionError(res.status, data.error ?? 'error');
  return data as BoardFromPicture;
}
