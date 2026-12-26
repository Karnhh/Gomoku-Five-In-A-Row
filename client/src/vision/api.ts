// Browser side of "read a board from a picture": prepare the picture and call
// the server. The neuro-symbolic logic itself is in ai/neuro-symbolic and runs
// on the server, where the API key is.
import type { BoardFromPicture, Corners } from '@gomoku/ai/neuro-symbolic';
import { CELLS, SIZE } from '@gomoku/shared/rules';
import { API } from '../apiBase.ts';

export type VisionMode = 'mock' | 'gemini';
export type VisionStatus = VisionMode | 'off' | 'unreachable' | 'restricted';

/** A transient failure must not turn into a cached "off" for the rest of the visit. */
export async function visionStatus(signal?: AbortSignal): Promise<VisionStatus> {
  if (!API) return 'off';
  try {
    const res = await fetch(`${API}/api/health`, { cache: 'no-store', redirect: 'error', signal });
    if (!res.ok) return 'unreachable';
    const data = await res.json();
    if (data.visionRestricted) return 'restricted';
    return ['mock', 'gemini', 'off'].includes(data.vision) ? data.vision : 'unreachable';
  } catch {
    return 'unreachable';
  }
}

/** Longest side of the pictures sent: enough to see the stones, small enough to upload quickly. */
const MAX_SIDE = 1280;

/** Upload and night mode share the same pixel budget. Keep the aspect ratio and never upscale. */
export function pictureSize(w: number, h: number) {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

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
  const { width, height } = pictureSize(sw, sh);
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
  const margin = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / (SIZE - 1);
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
export async function readBoardFromPicture(
  image: string,
  previous: number[] | null,
  expectedMode: VisionMode,
  signal?: AbortSignal,
): Promise<BoardFromPicture> {
  // The UI may have been left open through a deployment. Check before sending any bytes.
  const mode = await visionStatus(signal);
  if (mode === 'unreachable') throw new VisionError(0, 'network');
  if (mode !== expectedMode) throw new VisionError(409, 'mode changed');
  let res: Response;
  try {
    res = await fetch(`${API}/api/vision/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image, previous, expectedMode }),
      redirect: 'error',
      signal,
    });
  } catch {
    throw new VisionError(0, 'network');
  }
  if (!res.ok) throw new VisionError(res.status, 'read failed');
  const data = await res.json().catch(() => null);
  if (!validResult(data)) throw new VisionError(502, 'unexpected reply');
  return data;
}

const cellIndex = (value: number) => Number.isInteger(value) && value >= 0 && value < CELLS;
const point = (value: unknown) => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);

/** Check the fields used by the board, grid overlay and reading details before rendering. */
function validResult(data: BoardFromPicture | null): data is BoardFromPicture {
  const reading = data?.reading;
  if (!data || !reading) return false;
  const { attempts, corners, stones } = reading;
  return (
    (data.board === null ||
      (Array.isArray(data.board) &&
        data.board.length === CELLS &&
        data.board.every((value) => value === 0 || value === 1 || value === 2))) &&
    [null, 1, 2].includes(data.toMove) &&
    [null, 1, 2].includes(data.winner) &&
    (data.disagreements === null || Number.isInteger(data.disagreements)) &&
    Array.isArray(data.suspects) &&
    data.suspects.every(cellIndex) &&
    Array.isArray(attempts) &&
    attempts.every(
      (a) =>
        a &&
        Array.isArray(a.errors) &&
        a.errors.every((message) => typeof message === 'string') &&
        typeof a.raw === 'string' &&
        (a.model === null || typeof a.model === 'string') &&
        [null, 1, 2, 3].includes(a.failedGate),
    ) &&
    (corners === null ||
      (corners != null &&
        point(corners.topLeft) &&
        point(corners.topRight) &&
        point(corners.bottomLeft) &&
        point(corners.bottomRight))) &&
    Array.isArray(stones) &&
    stones.every((s) => s && cellIndex(s.cell) && point(s.point) && (s.color === 1 || s.color === 2))
  );
}
