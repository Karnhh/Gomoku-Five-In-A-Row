// HTTP routes for 3–8 player rooms (/api/multi). Same pattern as rooms.ts:
// load, apply one pure function from multigame.ts, write back with
// compare-and-swap, and log what happened.

import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { MAX_PLAYERS } from '@gomoku/shared/multi';
import { isClockMinutes } from '@gomoku/shared/room';
import {
  createMultiRoom,
  expireMultiClock,
  joinMulti,
  leaveMulti,
  moveMulti,
  multiView,
  newGameMulti,
  seatOf,
  setMultiReady,
  skipOffline,
  startMulti,
  validCell,
  validPlayers,
} from './multigame.ts';
import type { MultiRoom } from './multigame.ts';
import { sanitizeAdvice } from './log.ts';
import { multiEvent, multiMoveEvent, multiReadyEvents, recordMultiChange } from './multiLog.ts';
import type { RoomStore } from './store.ts';
import { checkCode, codeOf, newCode, newToken, roomNotFound, safe, trackSpectator, tokenOf } from './http.ts';
import { roomActions } from './roomActions.ts';
import { RATE_RULES, RateLimiter, limit } from './security.ts';

/**
 * The /api/multi routes: create, join, read (polled every second by players and
 * spectators), and the player actions ready, start, move, leave and new-game.
 */
export function multiRoomsRouter(
  store: RoomStore,
  clock: () => number = Date.now,
  limiter: RateLimiter = new RateLimiter(clock),
): Router {
  const router = Router();
  router.param('code', checkCode(limiter));

  /** Settle the active clock or an offline turn before accepting any action. */
  async function settle(room: MultiRoom, now: number): Promise<MultiRoom | null> {
    const expired = expireMultiClock(room, now);
    const skipped = expired ? null : skipOffline(room, now);
    const next = expired ?? skipped?.room;
    if (!next) return room;
    if (!(await store.replaceMulti(next))) return null;
    const events = expired
      ? [{ ...multiEvent(next, 'timeout', room.turn, now), clock: next.clock }]
      : (skipped?.skipped ?? []).map((seat) => multiEvent(next, 'skip', seat, now));
    await recordMultiChange(store, room, next, events, now);
    return { ...next, version: next.version + 1 };
  }

  const { joinRoom, mutate, readiness } = roomActions<MultiRoom, number>(clock, limiter, {
    load: (code) => store.getMulti(code),
    replace: (room) => store.replaceMulti(room),
    settle: (room, now, token) => {
      // Acting counts as being online, so the player is never skipped for it.
      const actor = seatOf(room, token);
      if (actor) room.seen = room.seen.map((at, s) => (s === actor ? now : at));
      return settle(room, now);
    },
    seatOf,
    view: multiView,
    record: (before, after, events, now) => recordMultiChange(store, before, after, events, now),
  });

  router.post(
    '/',
    limit(limiter, RATE_RULES.create),
    safe(async (req, res) => {
      const { players, minutes = 0 } = req.body ?? {};
      if (!isClockMinutes(minutes)) return res.status(400).json({ error: 'invalid clock duration' });
      if (!validPlayers(players)) return res.status(400).json({ error: 'players must be a whole number from 3 to 8' });
      const token = newToken();
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = newCode();
        // one code space for both kinds of room, so a code always leads to one room
        if (await store.get(code)) continue;
        const now = clock();
        const room = createMultiRoom(code, token, players, now, minutes);
        room.roomId = randomUUID();
        if (await store.insertMulti(room)) {
          await recordMultiChange(store, null, room, [{ ...multiEvent(room, 'create', 1, now), minutes }], now);
          return res.status(201).json({ code, token, seat: 1 });
        }
      }
      return res.status(503).json({ error: 'could not allocate a room code' });
    }),
  );

  router.post(
    '/:code/join',
    joinRoom('seat', joinMulti, (room, seat, now) => multiEvent(room, 'join', seat, now)),
  );

  router.get(
    '/:code',
    safe(async (req, res) => {
      const now = clock();
      const loaded = await store.getMulti(codeOf(req));
      if (!loaded) return roomNotFound(limiter, req, res);
      const key = tokenOf(req);
      const seat = seatOf(loaded, key);
      // count this poll before deciding who is offline
      if (seat && now - loaded.seen[seat] > 2000) {
        await store.touchMulti(loaded.code, seat, now);
        loaded.seen[seat] = now;
      }
      const room = await settle(loaded, now);
      if (!room) return res.status(409).json({ error: 'conflict, try again' });
      if (!seat) await trackSpectator(room, key, now, store.watchMulti.bind(store));
      res.set('Cache-Control', 'no-store');
      return res.json(multiView(room, seat, now));
    }),
  );

  // All seats can confirm at once. Allow for each other seat to win a concurrent write.
  router.post('/:code/ready', readiness(setMultiReady, multiReadyEvents, MAX_PLAYERS));

  router.post(
    '/:code/start',
    safe((req, res) =>
      mutate(req, res, startMulti, (_before, after, seat, now) => [multiEvent(after, 'start', seat, now)]),
    ),
  );

  router.post(
    '/:code/move',
    safe((req, res) => {
      const cell = req.body?.cell;
      if (!validCell(cell)) return res.status(400).json({ error: 'invalid move' });
      const advice = sanitizeAdvice(req.body?.advice);
      return mutate(
        req,
        res,
        (room, seat, now) => moveMulti(room, seat, cell, now),
        (before, after, seat, now) => [multiMoveEvent(before, after, seat, cell, advice, now)],
      );
    }),
  );

  router.post(
    '/:code/leave',
    safe((req, res) =>
      mutate(req, res, leaveMulti, (_before, after, seat, now) => [multiEvent(after, 'leave', seat, now)]),
    ),
  );

  router.post(
    '/:code/new-game',
    safe((req, res) => mutate(req, res, newGameMulti, multiReadyEvents, MAX_PLAYERS)),
  );

  return router;
}
