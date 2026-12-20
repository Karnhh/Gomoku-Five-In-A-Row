// HTTP routes for 3–8 player rooms (/api/multi). Same pattern as rooms.ts:
// load, apply one pure function from multigame.ts, write back with
// compare-and-swap, and log what happened.

import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { MAX_PLAYERS } from '@gomoku/shared/multi';
import { cellLabel } from '@gomoku/shared/rules';
import type { AdviceInfo } from '@gomoku/shared/room';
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
  validMultiMinutes,
  validPlayers,
} from './multigame.ts';
import type { MultiResult, MultiRoom } from './multigame.ts';
import { sanitizeAdvice } from './log.ts';
import type { EventType, GameRecord, LogEvent } from './log.ts';
import type { RoomStore } from './store.ts';
import {
  CLIENT_KEY,
  checkCode,
  codeOf,
  newCode,
  newToken,
  roomNotFound,
  safe,
  spectatorPoll,
  tokenOf,
} from './http.ts';
import { RATE_RULES, RateLimiter, limit } from './security.ts';

// ---------- log records ----------

/** An event with the fields every 3–8 player event has. */
const ev = (room: MultiRoom, type: EventType, seat: number | null, now: number): LogEvent => ({
  type,
  code: room.code,
  roomId: room.roomId,
  game: room.game,
  at: new Date(now),
  color: seat,
  mode: 'multi',
  players: room.players,
  ply: room.moves.length,
});

/** A confirmation only produces a start event if it was the last one needed. */
function readyEvents(before: MultiRoom, after: MultiRoom, seat: number, now: number): LogEvent[] {
  if (after.status !== 'playing') return [];
  return [before.status === 'finished' ? ev(after, 'new_game', seat, now) : ev(after, 'start', null, now)];
}

/** A stone was placed, with the time taken and what the advisor was showing. */
function moveEv(
  before: MultiRoom,
  after: MultiRoom,
  seat: number,
  cell: number,
  advice: AdviceInfo,
  now: number,
): LogEvent {
  return {
    ...ev(after, 'move', seat, now),
    cell,
    label: cellLabel(cell),
    thinkMs: before.turnStartedAt === null ? 0 : now - before.turnStartedAt,
    advice,
    adviceBest: advice.best === null ? null : cellLabel(advice.best),
    clock: after.clock,
  };
}

/** When a game has just ended: the 'finish' event and the game summary. */
function finish(before: MultiRoom, after: MultiRoom, now: number): { event: LogEvent; game: GameRecord } | null {
  if (before.status === 'finished' || after.status !== 'finished' || after.winner === null || after.reason === null)
    return null;
  const started = after.startedAt;
  return {
    event: { ...ev(after, 'finish', null, now), winner: after.winner, reason: after.reason },
    game: {
      code: after.code,
      roomId: after.roomId,
      game: after.game,
      minutes: after.minutes ?? 0,
      mode: 'multi',
      players: after.players,
      moves: after.moves,
      by: after.by,
      labels: after.moves.map(cellLabel),
      plies: after.moves.length,
      winner: after.winner,
      reason: after.reason,
      startedAt: started === null ? null : new Date(started),
      endedAt: new Date(now),
      durationMs: started === null ? null : now - started,
    },
  };
}

/** Write to the log, adding the finish records if the change ended the game. Logging never breaks a game. */
async function record(
  store: RoomStore,
  before: MultiRoom | null,
  after: MultiRoom,
  events: LogEvent[],
  now: number,
): Promise<void> {
  try {
    const fin = before ? finish(before, after, now) : null;
    for (const e of fin ? [...events, fin.event] : events) await store.log(e);
    if (fin) await store.saveGame(fin.game);
  } catch {
    console.error('log write failed');
  }
}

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
      ? [{ ...ev(next, 'timeout', room.turn, now), clock: next.clock }]
      : (skipped?.skipped ?? []).map((seat) => ev(next, 'skip', seat, now));
    await record(store, room, next, events, now);
    return { ...next, version: next.version + 1 };
  }

  async function mutate(
    req: Request,
    res: Response,
    fn: (room: MultiRoom, seat: number, now: number) => MultiResult,
    describe: (before: MultiRoom, after: MultiRoom, seat: number, now: number) => LogEvent[],
    attempts = 2,
  ) {
    const code = codeOf(req);
    for (let attempt = 0; attempt < attempts; attempt++) {
      const now = clock();
      const loaded = await store.getMulti(code);
      if (!loaded) return roomNotFound(limiter, req, res);
      // acting counts as being online, so the player is never skipped for it
      const actor = seatOf(loaded, tokenOf(req));
      if (actor) loaded.seen = loaded.seen.map((at, s) => (s === actor ? now : at));
      const room = await settle(loaded, now);
      if (!room) continue;
      const seat = seatOf(room, tokenOf(req));
      if (!seat) return res.status(403).json({ error: 'you are not a player in this room' });
      const r = fn(room, seat, now);
      if (!r.ok) return res.status(r.status).json({ error: r.error, room: multiView(room, seat, now) });
      if (r.room === room) return res.json(multiView(room, seat, now));
      if (await store.replaceMulti(r.room)) {
        await record(store, room, r.room, describe(room, r.room, seat, now), now);
        return res.json(multiView({ ...r.room, version: r.room.version + 1 }, seatOf(r.room, tokenOf(req)), now));
      }
    }
    return res.status(409).json({ error: 'conflict, try again' });
  }

  router.post(
    '/',
    limit(limiter, RATE_RULES.create),
    safe(async (req, res) => {
      const { players, minutes = 0 } = req.body ?? {};
      if (!validMultiMinutes(minutes)) return res.status(400).json({ error: 'invalid clock duration' });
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
          await record(store, null, room, [{ ...ev(room, 'create', 1, now), minutes }], now);
          return res.status(201).json({ code, token, seat: 1 });
        }
      }
      return res.status(503).json({ error: 'could not allocate a room code' });
    }),
  );

  router.post(
    '/:code/join',
    safe(async (req, res) => {
      const code = codeOf(req);
      for (let attempt = 0; attempt < 2; attempt++) {
        const now = clock();
        const room = await store.getMulti(code);
        if (!room) return roomNotFound(limiter, req, res);
        const offered = tokenOf(req);
        const mine = seatOf(room, offered);
        if (mine) return res.json({ token: offered, seat: mine });
        const token = offered && CLIENT_KEY.test(offered) ? offered : newToken();
        const r = joinMulti(room, token, now);
        if (!r.ok) return res.json({ spectator: true });
        if (await store.replaceMulti(r.room)) {
          const seat = seatOf(r.room, token) as number;
          await record(store, room, r.room, [ev(r.room, 'join', seat, now)], now);
          return res.json({ token, seat });
        }
      }
      return res.status(409).json({ error: 'conflict, try again' });
    }),
  );

  router.get(
    '/:code',
    safe(async (req, res) => {
      const now = clock();
      const loaded = await store.getMulti(codeOf(req));
      if (!loaded) return roomNotFound(limiter, req, res);
      const seat = seatOf(loaded, tokenOf(req));
      // count this poll before deciding who is offline
      if (seat && now - loaded.seen[seat] > 2000) {
        await store.touchMulti(loaded.code, seat, now);
        loaded.seen[seat] = now;
      }
      const room = await settle(loaded, now);
      if (!room) return res.status(409).json({ error: 'conflict, try again' });
      const key = tokenOf(req);
      if (!seat && key && CLIENT_KEY.test(key)) {
        const w = spectatorPoll(room.watchers, key, now);
        if (w) {
          await store.watchMulti(room.code, w.id, now, w.stale);
          room.watchers = w.next;
        }
      }
      res.set('Cache-Control', 'no-store');
      return res.json(multiView(room, seat, now));
    }),
  );

  router.post(
    '/:code/ready',
    safe((req, res) => {
      const { ready, game } = req.body ?? {};
      if (typeof ready !== 'boolean' || !Number.isSafeInteger(game) || game < 1)
        return res.status(400).json({ error: 'invalid readiness or game number' });
      // All seats can confirm at once. Allow for each other seat to win a concurrent write.
      return mutate(
        req,
        res,
        (room, seat, now) => setMultiReady(room, seat, ready, game, now),
        readyEvents,
        MAX_PLAYERS,
      );
    }),
  );

  router.post(
    '/:code/start',
    safe((req, res) => mutate(req, res, startMulti, (_before, after, seat, now) => [ev(after, 'start', seat, now)])),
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
        (before, after, seat, now) => [moveEv(before, after, seat, cell, advice, now)],
      );
    }),
  );

  router.post(
    '/:code/leave',
    safe((req, res) => mutate(req, res, leaveMulti, (_before, after, seat, now) => [ev(after, 'leave', seat, now)])),
  );

  router.post(
    '/:code/new-game',
    safe((req, res) => mutate(req, res, newGameMulti, readyEvents, MAX_PLAYERS)),
  );

  return router;
}
