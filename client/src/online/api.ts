// Calls to the two-player room API (/api/rooms), the request helper shared with
// multiApi.ts, and where this browser keeps its seat keys. The server URL is
// baked in at build time from VITE_API_URL; in development it falls back to the
// local Express server.
import type { AdviceInfo, CreateRoomReply, First, JoinRoomReply, RoomView } from '@gomoku/shared/room';

/** Base URL of the API server, without a trailing slash. */
export const API = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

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

/** Send one request to /api`path` and return the JSON reply; throws ApiError on failure. */
export async function call<T>(method: string, path: string, token?: string | null, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'error', data.room);
  return data as T;
}

// The token is this browser's proof of which seat it holds. No login needed.
const key = (code: string) => `gomoku-room-${code.toUpperCase()}`;

/** This browser's saved seat token for a room, or null. */
export function loadToken(code: string): string | null {
  try {
    return localStorage.getItem(key(code));
  } catch {
    return null;
  }
}
/** Remember this browser's seat token for a room (silently skipped if storage is unavailable). */
export function saveToken(code: string, token: string): void {
  try {
    localStorage.setItem(key(code), token);
  } catch {
    /* storage unavailable */
  }
}

/** when storage is unavailable the key still has to stay the same for the whole visit */
const sessionKeys = new Map<string, string>();

/**
 * This browser's seat key for a room: the stored one, or a new random one that
 * is saved before the first request. Sending the same key on every attempt makes
 * joining repeatable: a second request gets the same seat instead of "room full".
 */
export function seatKey(code: string): string {
  const id = code.toUpperCase();
  const known = loadToken(id) ?? sessionKeys.get(id);
  if (known) return known;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const fresh = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  sessionKeys.set(id, fresh);
  saveToken(id, fresh);
  return fresh;
}

/** Create a two-player room. */
export const createRoom = (first: First, minutes: number) =>
  call<CreateRoomReply>('POST', '/rooms', null, { first, minutes });
/** Take a seat with this browser's key, or learn that the room is full. */
export const joinRoom = (code: string, key: string) => call<JoinRoomReply>('POST', `/rooms/${code}/join`, key);
/** The room as this player (or a spectator, with a null or unknown token) sees it. */
export const getRoom = (code: string, token: string | null) => call<RoomView>('GET', `/rooms/${code}`, token);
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
