// Small HTTP helpers shared by the routes.
import type { NextFunction, Request, Response } from 'express';
import { ROOM_ERRORS, isRoomCode } from '@gomoku/shared/room';
import { RATE_RULES, clientId, tooMany } from './rateLimits.ts';
import type { RateLimiter } from './rateLimits.ts';

const BEARER = 'Bearer ';

/** The seat token sent as `Authorization: Bearer <token>`, if any. */
export const tokenOf = (req: Request): string | undefined => {
  const header = req.header('authorization');
  return header?.startsWith(BEARER) ? header.slice(BEARER.length) : undefined;
};

/** The room code in the URL, in capitals (codes are typed in either case). */
export const codeOf = (req: Request): string => String(req.params.code ?? '').toUpperCase();

/** Answer that a room does not exist, counting it against the client's limit on misses. */
export function roomNotFound(limiter: RateLimiter, req: Request, res: Response): Response {
  limiter.take(RATE_RULES.miss, clientId(req));
  return res.status(ROOM_ERRORS.notfound.status).json(ROOM_ERRORS.notfound.body);
}

/**
 * Router check for the :code parameter. A client that has guessed too many
 * codes that do not exist is refused before the database is read, and a code
 * that cannot exist is a miss at once.
 */
export const checkCode =
  (limiter: RateLimiter) =>
  (req: Request, res: Response, next: NextFunction): unknown => {
    const wait = limiter.waitFor(RATE_RULES.miss, clientId(req));
    if (wait) return tooMany(res, wait);
    if (!isRoomCode(codeOf(req))) return roomNotFound(limiter, req, res);
    return next();
  };

/** A route handler that may return a promise. */
export type Handler = (req: Request, res: Response) => unknown;

/** Sends every error of a handler, thrown at once or later, on to next(). */
export const safe = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve()
    .then(() => fn(req, res))
    .catch(next);
};
