import { ROOM_ERRORS } from '@gomoku/shared/room';
import { API } from '../apiBase.ts';
import { isRecord } from './roomPayload.ts';
import type { Guard } from './roomPayload.ts';

// Leave time for another poll within the six-second presence window. Writes can take longer.
const ROOM_TIMEOUT_MS = { GET: 4_000, POST: 10_000 };

export class ApiError extends Error {
  readonly status: number;
  readonly room: unknown;
  readonly code: unknown;

  constructor(status: number, message: string, room?: unknown, code?: unknown) {
    super(message);
    this.status = status;
    this.room = room;
    this.code = code;
  }
}

export type RoomProblem = keyof typeof ROOM_ERRORS | 'network';

/** Only an explicit API response can expire a saved seat or disable the lobby. */
export function roomProblem(error: unknown): RoomProblem {
  if (!(error instanceof ApiError)) return 'network';
  for (const reason of ['notfound', 'disabled'] as const) {
    const { status, body } = ROOM_ERRORS[reason];
    if (status !== error.status) continue;
    // An older deployment sends the English message alone. Never infer expiry from a proxy response.
    if (error.code === undefined ? error.message === body.error : error.code === body.code) return reason;
  }
  return 'network';
}

export async function readRoomReply<T>(
  method: 'GET' | 'POST',
  path: string,
  token: string | null,
  check: Guard<T>,
  body?: unknown,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ROOM_TIMEOUT_MS[method]);
  let response: Response;
  let data: unknown;
  try {
    response = await fetch(`${API}/api${path}`, {
      method,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
    });
    data = await response.json().catch((error: unknown) => {
      if (controller.signal.aborted) throw error;
      return null;
    });
  } catch {
    throw new ApiError(0, 'network');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    const error = isRecord(data) ? data : {};
    throw new ApiError(
      response.status,
      typeof error.error === 'string' ? error.error : 'error',
      error.room,
      error.code,
    );
  }
  if (!check(data)) throw new ApiError(0, 'invalid response');
  return data;
}

export type RoomAction<T> = { ok: true; room: T } | { ok: false; status: number; room?: T };

/** A rejected action may carry a fresh room. Apply the same contract as for a successful reply. */
export async function sendRoomAction<T>(
  path: string,
  token: string,
  check: Guard<T>,
  body?: unknown,
): Promise<RoomAction<T>> {
  try {
    return { ok: true, room: await readRoomReply('POST', path, token, check, body) };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { ok: false, status: error.status, room: check(error.room) ? error.room : undefined };
  }
}
