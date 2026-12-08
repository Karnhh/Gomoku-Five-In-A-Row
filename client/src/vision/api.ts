// Browser side of "read a board from a picture": prepare the pictures and call
// the server. The neuro-symbolic logic itself is in ai/neuro-symbolic and runs
// on the server, where the API key is.
import type { BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { API } from '../online/api.ts';

export type VisionStatus = 'gemini' | 'mock' | 'off' | 'unreachable';

/** Is reading pictures available on the server? */
export async function visionStatus(): Promise<VisionStatus> {
  try {
    const res = await fetch(`${API}/api/health`, { cache: 'no-store' });
    const data = await res.json();
    return data.vision === 'gemini' || data.vision === 'mock' ? data.vision : 'off';
  } catch {
    return 'unreachable';
  }
}

/** Longest side of the pictures sent: enough to see the stones, small enough to upload quickly. */
const MAX_SIDE = 1280;

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('not an image')); };
    img.src = url;
  });
}

/**
 * The picture shrunk to MAX_SIDE, and a copy turned 90° clockwise. The turned
 * copy is read separately, and the two readings are compared (gate 3).
 */
export async function preparePictures(file: Blob): Promise<{ image: string; turned: string; preview: string }> {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const flat = document.createElement('canvas');
  flat.width = w; flat.height = h;
  flat.getContext('2d')!.drawImage(img, 0, 0, w, h);

  const turned = document.createElement('canvas');
  turned.width = h; turned.height = w;
  const ctx = turned.getContext('2d')!;
  ctx.translate(h, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, 0, 0, w, h);

  const image = flat.toDataURL('image/jpeg', 0.9);
  return { image, turned: turned.toDataURL('image/jpeg', 0.9), preview: image };
}

export class VisionError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export async function readBoardFromPicture(image: string, turned: string | null): Promise<BoardFromPicture> {
  let res: Response;
  try {
    res = await fetch(`${API}/api/vision/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image, turned }),
    });
  } catch {
    throw new VisionError(0, 'network');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new VisionError(res.status, data.error ?? 'error');
  return data as BoardFromPicture;
}
