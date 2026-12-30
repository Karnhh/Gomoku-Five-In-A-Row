// Browser side of "read a board from a picture": calls the server. The
// neuro-symbolic logic itself is in ai/neuro-symbolic and runs on the server,
// where the API key is.
import type { BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { API } from '../apiBase.ts';
import { isRecord } from '../guards.ts';
import { isBoardFromPicture } from './readingPayload.ts';

const MODES = ['mock', 'gemini'] as const;
/** What reads the pictures: a stand-in with one fixed answer, or Google's model. */
export type VisionMode = (typeof MODES)[number];
/** The same, or why no picture can be read now. */
export type VisionStatus = VisionMode | 'off' | 'unreachable' | 'restricted';

/** Can pictures be read? */
export const isMode = (value: unknown): value is VisionMode => MODES.some((mode) => mode === value);

/** A transient failure must not turn into a cached "off" for the rest of the visit. */
export async function visionStatus(signal?: AbortSignal): Promise<VisionStatus> {
  if (!API) return 'off';
  try {
    const res = await fetch(`${API}/api/health`, { cache: 'no-store', redirect: 'error', signal });
    const data: unknown = res.ok ? await res.json() : null;
    if (!isRecord(data)) return 'unreachable';
    if (data.visionRestricted) return 'restricted';
    return isMode(data.vision) || data.vision === 'off' ? data.vision : 'unreachable';
  } catch {
    return 'unreachable';
  }
}

/** Why a picture was not read, by the HTTP status of the answer; 0 if there was none. */
export const FAILED = {
  unreachable: 0,
  modeChanged: 409,
  quota: 429,
  region: 451,
  badAnswer: 502,
  busy: 503,
  timeout: 504,
} as const;

/** A picture that was not read. */
export class VisionError extends Error {
  /** see FAILED */
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** A picture to read, as the person agreed to have it read. */
export interface PictureRequest {
  /** a JPEG data URL */
  image: string;
  /** the board from an earlier reading of the same position, to compare with */
  previous: number[] | null;
  expectedMode: VisionMode;
}

/** Sends a picture, and gives back what was read from it. Throws a VisionError if there is no answer to use. */
export async function readBoardFromPicture(request: PictureRequest, signal?: AbortSignal): Promise<BoardFromPicture> {
  // The UI may have been left open through a deployment. Check before sending any bytes.
  const mode = await visionStatus(signal);
  if (mode === 'unreachable') throw new VisionError(FAILED.unreachable, 'network');
  if (mode !== request.expectedMode) throw new VisionError(FAILED.modeChanged, 'mode changed');
  const res = await fetch(`${API}/api/vision/read`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    redirect: 'error',
    signal,
  }).catch(() => {
    throw new VisionError(FAILED.unreachable, 'network');
  });
  if (!res.ok) throw new VisionError(res.status, 'read failed');
  const data: unknown = await res.json().catch(() => null);
  if (!isBoardFromPicture(data)) throw new VisionError(FAILED.badAnswer, 'unexpected reply');
  return data;
}
