// Calls to the two-player room API (/api/rooms), the request helper shared with
// multiApi.ts, and where this browser keeps its seat keys. The server URL is
// baked in at build time from VITE_API_URL; in development it falls back to the
// local Express server.
import type { AdviceInfo, CreateRoomReply, First, JoinRoomReply, RoomView } from '@gomoku/shared/room';

/** Base URL of the API server, without a trailing slash. */
export const API = (import.meta.env?.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** A failed call: the HTTP status (0 = the server could not be reached) and the server's message. */
export class ApiError extends Error {
  status: number;
  /** on a rejected action the server sends the current room back */
  room?: RoomView;
  constructor(status: number, message: string, room?: RoomView) {
    super(message);
    this.status = status;
    this.room = room;
  }
}

/** A deployment's HTML error page must never cause a saved seat to be removed. */
export function roomProblem(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404 && error.message === 'room not found') return 'notfound';
    if (error.status === 503 && error.message === 'online rooms are unavailable') return 'disabled';
  }
  return 'network';
}

/** Send one request to /api`path` and return the JSON reply; throws ApiError on failure. */
export async function call<T>(method: string, path: string, token?: string | null, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'error', data?.room);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ApiError(0, 'invalid response');
  return data as T;
}

export { loadToken, saveToken, seatKey } from './seat.ts';

/** Create a two-player room. */
export const createRoom = (first: First, minutes: number) =>
  call<CreateRoomReply>('POST', '/rooms', null, { first, minutes });
/** Take a seat with this browser's key, or learn that the room is full. */
export const joinRoom = (code: string, key: string) => call<JoinRoomReply>('POST', `/rooms/${code}/join`, key);
/** The room as this player (or a spectator, with a null or unknown token) sees it. */
export const getRoom = (code: string, token: string | null) => call<RoomView>('GET', `/rooms/${code}`, token);
/** Set the desired state explicitly so a retry cannot toggle it back. */
export const sendReady = (code: string, token: string, ready: boolean, game: number) =>
  call<RoomView>('POST', `/rooms/${code}/ready`, token, { ready, game });
/** Place a stone, with what the advisor was showing. */
export const sendMove = (code: string, token: string, cell: number, advice: AdviceInfo) =>
  call<RoomView>('POST', `/rooms/${code}/move`, token, { cell, advice });
/** Resign the game. */
export const sendResign = (code: string, token: string) => call<RoomView>('POST', `/rooms/${code}/resign`, token);
/** Ask to take back the last move, or answer or withdraw such a request. */
export const sendUndo = (code: string, token: string, action: 'request' | 'accept' | 'decline' | 'cancel') =>
  call<RoomView>('POST', `/rooms/${code}/undo`, token, { action });
/** Ask for a time-out of `seconds`, or answer or withdraw such a request. */
export const sendPause = (
  code: string,
  token: string,
  action: 'request' | 'accept' | 'decline' | 'cancel',
  seconds?: number,
) => call<RoomView>('POST', `/rooms/${code}/pause`, token, { action, seconds });
/** Ask for another game; the second request starts it. */
export const sendRematch = (code: string, token: string) => call<RoomView>('POST', `/rooms/${code}/rematch`, token);
