// Small HTTP helpers shared by the two room routers (rooms.ts and multirooms.ts).

import { randomBytes, randomInt } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, isRoomCode } from '@gomoku/shared/room';
import { RATE_RULES, clientId, hashToken, tooMany } from './security.ts';
import type { RateLimiter } from './security.ts';

/** A random room code, from a cryptographically secure generator. */
export const newCode = (): string =>
  Array.from({ length: ROOM_CODE_LENGTH }, () => ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)]).join('');

/** A random seat token made by the server: 32 hex characters (128 random bits). */
export const newToken = (): string => randomBytes(16).toString('hex');

/** What a browser-chosen seat key must look like: the same shape as a server-made token. */
export const CLIENT_KEY = /^[0-9a-f]{32}$/;

/** The seat token sent as `Authorization: Bearer <token>`, if any. */
export const tokenOf = (req: Request): string | undefined => {
  const h = req.header('authorization');
  return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
};

/** The room code in the URL, in capitals (codes are typed in either case). */
export const codeOf = (req: Request): string => String(req.params.code ?? '').toUpperCase();

/** Answer 404 for a room that does not exist, counting it against the client's limit on misses. */
export function roomNotFound(limiter: RateLimiter, req: Request, res: Response): Response {
  limiter.take(RATE_RULES.miss, clientId(req));
  return res.status(404).json({ error: 'room not found' });
}

/**
 * Router check for the :code parameter. A client that has guessed too many
 * codes that do not exist is refused before the database is read, and a code
 * that cannot exist is a miss at once.
 */
export const checkCode =
  (limiter: RateLimiter) =>
  (req: Request, res: Response, next: NextFunction, raw: string): unknown => {
    const wait = limiter.over(RATE_RULES.miss, clientId(req));
    if (wait) return tooMany(res, wait);
    if (!isRoomCode(String(raw).toUpperCase())) return roomNotFound(limiter, req, res);
    return next();
  };

/** Spectators counted per room at most; more can watch, but are not added to the stored list. */
export const MAX_WATCHERS = 100;

/**
 * The change to a room's spectator list for one spectator poll, or null when
 * nothing needs writing. Spectators are kept under a hash of their browser key,
 * and anyone gone for a minute is dropped.
 */
export function spectatorPoll(
  watchers: Record<string, number> | undefined,
  key: string,
  now: number,
): { id: string; stale: string[]; next: Record<string, number> } | null {
  const all = watchers ?? {};
  const id = hashToken(key);
  const last = all[id];
  if (last !== undefined && now - last <= 2000) return null;
  const stale = Object.keys(all).filter((k) => k !== id && now - all[k] > 60_000);
  if (!(id in all) && Object.keys(all).length - stale.length >= MAX_WATCHERS) return null;
  const next = { ...all, [id]: now };
  for (const k of stale) delete next[k];
  return { id, stale, next };
}

/** Apply the same spectator limit and expiry policy in either room collection. */
export async function trackSpectator(
  room: { code: string; watchers?: Record<string, number> },
  key: string | undefined,
  now: number,
  watch: (code: string, id: string, now: number, stale: string[]) => Promise<void>,
): Promise<void> {
  if (!key || !CLIENT_KEY.test(key)) return;
  const poll = spectatorPoll(room.watchers, key, now);
  if (!poll) return;
  await watch(room.code, poll.id, now, poll.stale);
  room.watchers = poll.next;
}

/** A route handler that may return a promise. */
export type Handler = (req: Request, res: Response) => unknown;

/** Express 4 does not catch rejected promises, so send every handler's errors on to next(). */
export const safe = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve()
    .then(() => fn(req, res))
    .catch(next);
};
