// HTTP routes for two-player rooms (/api/rooms). Each handler loads the room,
// applies one pure function from game.ts, and writes the result back with
// compare-and-swap, so two requests at once can never both win.

import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { isClockMinutes } from '@gomoku/shared/room';
import type { Player } from '@gomoku/shared/rules';
import {
  colorOf,
  createRoom,
  isRequestAction,
  join,
  move,
  pause,
  rematch,
  resign,
  setReady,
  timeout,
  undo,
  view,
} from './game.ts';
import type { Room } from './game.ts';
import { createEvent, finishRecords, joinEvent, moveEvent, sanitizeAdvice, simpleEvent, timeoutEvent } from './log.ts';
import type { GameRecord, LogEvent } from './log.ts';
import type { RoomStore } from './store.ts';
import { checkCode, codeOf, newCode, newToken, roomNotFound, safe, trackSpectator, tokenOf } from './http.ts';
import { roomActions } from './roomActions.ts';
import { RATE_RULES, RateLimiter, limit } from './security.ts';

/** Write to the log. Logging must never break a game, so failures are only reported. */
async function record(store: RoomStore, events: LogEvent[], game?: GameRecord): Promise<void> {
  try {
    for (const e of events) await store.log(e);
    if (game) await store.saveGame(game);
  } catch {
    console.error('log write failed');
  }
}

/** The events for one successful change, plus the finish records if it ended the game. */
async function recordChange(
  store: RoomStore,
  before: Room,
  after: Room,
  events: LogEvent[],
  now: number,
): Promise<void> {
  const fin = finishRecords(before, after, now);
  await record(store, fin ? [...events, fin.event] : events, fin?.game);
}

/** Rewrite a room whose clock has run out, so every later read sees the result. */
async function settle(store: RoomStore, room: Room, now: number): Promise<Room> {
  const over = timeout(room, now);
  if (!over) return room;
  // if someone else wrote first, the reload below picks that up (and they logged it)
  if (await store.replace(over)) await recordChange(store, room, over, [timeoutEvent(room, now)], now);
  return (await store.get(room.code)) ?? over;
}

/**
 * The /api/rooms routes: create, join, read (polled every second by players and
 * spectators), and the player actions ready, move, resign, undo, pause and rematch.
 */
export function roomsRouter(
  store: RoomStore,
  clock: () => number = Date.now,
  limiter: RateLimiter = new RateLimiter(clock),
): Router {
  const router = Router();
  router.param('code', checkCode(limiter));

  const { joinRoom, mutate, readiness } = roomActions<Room, Player>(clock, limiter, {
    load: (code) => store.get(code),
    replace: (room) => store.replace(room),
    settle: (room, now) => settle(store, room, now),
    seatOf: colorOf,
    view,
    record: (before, after, events, now) => recordChange(store, before, after, events, now),
  });

  router.post(
    '/',
    limit(limiter, RATE_RULES.create),
    safe(async (req, res) => {
      const first = ['me', 'opponent', 'random'].includes(req.body?.first) ? req.body.first : 'random';
      const minutes = isClockMinutes(req.body?.minutes) ? req.body.minutes : 5;
      const token = newToken();
      for (let attempt = 0; attempt < 5; attempt++) {
        const room = createRoom(newCode(), token, first, minutes, clock());
        room.roomId = randomUUID();
        // one code space for both kinds of room: skip codes a 3–8 player room is using.
        // Two-player rooms must never depend on the 3–8 player storage, so a failed look-up counts as free.
        const taken = await store.getMulti(room.code).catch(() => null);
        if (taken) continue;
        if (await store.insert(room)) {
          await record(store, [createEvent(room, colorOf(room, token) as Player, first, clock())]);
          return res.status(201).json({ code: room.code, token, color: colorOf(room, token) });
        }
      }
      return res.status(503).json({ error: 'could not allocate a room code' });
    }),
  );

  router.post('/:code/join', joinRoom('color', join, joinEvent));

  router.get(
    '/:code',
    safe(async (req, res) => {
      const now = clock();
      const loaded = await store.get(codeOf(req));
      if (!loaded) return roomNotFound(limiter, req, res);
      const room = await settle(store, loaded, now);
      const key = tokenOf(req);
      const color = colorOf(room, key);
      if (color && now - room.seen[color] > 2000) {
        await store.touch(room.code, color, now);
        room.seen[color] = now;
      }
      if (!color) await trackSpectator(room, key, now, store.watch.bind(store));
      res.set('Cache-Control', 'no-store');
      return res.json(view(room, color, now));
    }),
  );

  router.post(
    '/:code/ready',
    readiness(setReady, (_before, after, color, now) =>
      after.status === 'playing' ? [simpleEvent(after, 'start', color, now)] : [],
    ),
  );
  router.post(
    '/:code/move',
    safe((req, res) => {
      const cell = req.body?.cell;
      const advice = sanitizeAdvice(req.body?.advice);
      return mutate(
        req,
        res,
        (room, color, now) => move(room, color, cell, now),
        (before, after, color, now) => [moveEvent(before, after, color, cell, advice, now)],
      );
    }),
  );
  router.post(
    '/:code/resign',
    safe((req, res) =>
      mutate(req, res, resign, (_before, after, color, now) => [simpleEvent(after, 'resign', color, now)]),
    ),
  );
  router.post(
    '/:code/undo',
    safe((req, res) => {
      const action = req.body?.action;
      if (!isRequestAction(action)) return res.status(400).json({ error: 'bad action' });
      return mutate(
        req,
        res,
        (room, color, now) => undo(room, color, action, now),
        (before, _after, color, now) => [simpleEvent(before, `undo_${action}`, color, now)],
      );
    }),
  );
  router.post(
    '/:code/pause',
    safe((req, res) => {
      const action = req.body?.action;
      if (!isRequestAction(action)) return res.status(400).json({ error: 'bad action' });
      const seconds = req.body?.seconds;
      return mutate(
        req,
        res,
        (room, color, now) => pause(room, color, action, seconds, now),
        (before, after, color, now) => [
          {
            ...simpleEvent(after, `pause_${action}`, color, now),
            seconds: (after.pause ?? before.pause)?.seconds,
          },
        ],
      );
    }),
  );
  router.post(
    '/:code/rematch',
    safe((req, res) =>
      mutate(req, res, rematch, (before, after, color, now) =>
        after.status === 'playing'
          ? [simpleEvent(after, 'rematch_start', color, now)]
          : before.rematchBy === after.rematchBy
            ? []
            : [simpleEvent(after, 'rematch_request', color, now)],
      ),
    ),
  );

  return router;
}
