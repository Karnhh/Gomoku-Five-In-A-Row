// Sends the requests about rooms and turns every way they can fail into an ApiError.
import { ROOM_ERRORS } from '@gomoku/shared/room';
import { API } from '../apiBase.ts';
import { isRecord, isText } from '../guards.ts';
import type { Guard } from '../guards.ts';

// Leave time for another poll within the six-second presence window. Writes can take longer.
const ROOM_TIMEOUT_MS = { GET: 4_000, POST: 10_000 };

/** A request that failed: refused by the server, or without an answer that can be used. */
export class ApiError extends Error {
  /** the HTTP status, or NO_CONNECTION */
  readonly status: number;
  /** the room as it is, which the server sends along with a refusal */
  readonly room: unknown;
  readonly code: unknown;

  constructor(status: number, message: string, room?: unknown, code?: unknown) {
    super(message);
    this.status = status;
    this.room = room;
    this.code = code;
  }
}

/** Why the page cannot show its room. */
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

/** A request to the API; `token` proves the seat. */
export interface RoomRequest {
  method: keyof typeof ROOM_TIMEOUT_MS;
  path: string;
  token?: string | null;
  body?: unknown;
}

/** The status of a request that got no usable answer. */
export const NO_CONNECTION = 0;

/** The answer and its JSON (null if it is none), or an error if it did not arrive in time. */
async function send({ method, path, token, body }: RoomRequest): Promise<{ response: Response; data: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ROOM_TIMEOUT_MS[method]);
  try {
    const response = await fetch(`${API}/api${path}`, {
      method,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
    });
    const data: unknown = await response.json().catch((error: unknown) => {
      if (controller.signal.aborted) throw error;
      return null;
    });
    return { response, data };
  } catch {
    throw new ApiError(NO_CONNECTION, 'network');
  } finally {
    clearTimeout(timer);
  }
}

/** Sends a request and gives back its answer, once that has passed the check. Throws an ApiError otherwise. */
export async function readRoomReply<T>(request: RoomRequest, check: Guard<T>): Promise<T> {
  const { response, data } = await send(request);
  if (!response.ok) {
    const { error, room, code } = isRecord(data) ? data : {};
    throw new ApiError(response.status, isText(error) ? error : 'error', room, code);
  }
  if (!check(data)) throw new ApiError(NO_CONNECTION, 'invalid response');
  return data;
}

/** What became of something a player did. */
export type RoomAction<T> = { ok: true; room: T } | { ok: false; status: number; room?: T };

/** A rejected action may carry a fresh room. Apply the same contract as for a successful reply. */
export async function sendRoomAction<T>(request: Omit<RoomRequest, 'method'>, check: Guard<T>): Promise<RoomAction<T>> {
  try {
    return { ok: true, room: await readRoomReply({ method: 'POST', ...request }, check) };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { ok: false, status: error.status, room: check(error.room) ? error.room : undefined };
  }
}
