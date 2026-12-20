import { API } from '../apiBase.ts';
import { isRecord } from './roomPayload.ts';
import type { Guard } from './roomPayload.ts';

export class ApiError extends Error {
  readonly status: number;
  readonly room: unknown;

  constructor(status: number, message: string, room?: unknown) {
    super(message);
    this.status = status;
    this.room = room;
  }
}

/** Only an explicit API response can expire a saved seat or disable the lobby. */
export function roomProblem(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404 && error.message === 'room not found') return 'notfound';
    if (error.status === 503 && error.message === 'online rooms are unavailable') return 'disabled';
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
  let response: Response;
  try {
    response = await fetch(`${API}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = isRecord(data) ? data : {};
    throw new ApiError(response.status, typeof error.error === 'string' ? error.error : 'error', error.room);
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
