// HTTP actions common to both room modes. Rules and clock settlement stay with each mode.
import type { Request, Response } from 'express';
import { MAX_PLAYERS } from '@gomoku/shared/multi';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { RoomView } from '@gomoku/shared/room';
import { codeOf, newToken, roomNotFound, safe, tokenOf } from './http.ts';
import type { LogEvent } from './log.ts';
import type { RoomResult } from './roomResult.ts';
import type { RateLimiter } from './security.ts';
import { CLIENT_KEY, trackPlayer, trackSpectator } from './presence.ts';
import type { LiveRoom, RoomStore } from './store.ts';

interface RoomMode<R, Seat> {
  load: (code: string) => Promise<R | null>;
  settle: (room: R, now: number, token: string | undefined) => Promise<R | null>;
  seatOf: (room: R, token: string | undefined) => Seat | null;
  view: (room: R, seat: Seat | null, now: number) => RoomView | MultiRoomView;
  record: (before: R, after: R, events: LogEvent[], now: number) => Promise<void>;
}

/**
 * How often a change is tried. Everybody in a room may join, confirm or leave at the same moment; one
 * of them is written at a time, and the others look at the room again.
 */
const ATTEMPTS = MAX_PLAYERS;

type Describe<R, Seat> = (before: R, after: R, seat: Seat, now: number) => LogEvent[];

export function roomActions<R extends LiveRoom, Seat extends number>(
  clock: () => number,
  limiter: RateLimiter,
  store: RoomStore,
  mode: RoomMode<R, Seat>,
) {
  // Only a lost compare-and-swap returns null. Retry against a fresh room and clock.
  async function update(
    req: Request,
    res: Response,
    apply: (room: R, now: number) => Promise<Response | null>,
  ): Promise<Response> {
    const code = codeOf(req);
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const now = clock();
      const loaded = await mode.load(code);
      if (!loaded) return roomNotFound(limiter, req, res);
      const response = await apply(loaded, now);
      if (response) return response;
    }
    return res.status(409).json({ error: 'conflict, try again' });
  }

  // Presence is part of the decision to skip a turn. If the decision loses
  // a race with a returning player, update() recalculates from a new snapshot.
  const poll = safe((req, res) =>
    update(req, res, async (loaded, now) => {
      const key = tokenOf(req);
      const seat = mode.seatOf(loaded, key);
      if (seat) await trackPlayer(store, loaded, seat, now);
      const room = await mode.settle(loaded, now, undefined);
      if (!room) return null;
      if (!seat) await trackSpectator(store, room, key, now);
      res.set('Cache-Control', 'no-store');
      return res.json(mode.view(room, seat, now));
    }),
  );

  function joinRoom(
    field: 'color' | 'seat',
    join: (room: R, token: string, now: number) => RoomResult<R>,
    event: (room: R, seat: Seat, now: number) => LogEvent,
  ) {
    return safe((req, res) =>
      update(req, res, async (room, now) => {
        // A browser can repeat a lost join with its original key and recover the same seat.
        const offered = tokenOf(req);
        const mine = mode.seatOf(room, offered);
        if (mine) return res.json({ token: offered, [field]: mine });
        const token = offered && CLIENT_KEY.test(offered) ? offered : newToken();
        const result = join(room, token, now);
        if (!result.ok) return res.json({ spectator: true });
        if (!(await store.replace(result.room))) return null;
        const seat = mode.seatOf(result.room, token)!;
        await mode.record(room, result.room, [event(result.room, seat, now)], now);
        return res.json({ token, [field]: seat });
      }),
    );
  }

  function mutate(
    req: Request,
    res: Response,
    action: (room: R, seat: Seat, now: number) => RoomResult<R>,
    describe: Describe<R, Seat>,
  ) {
    const token = tokenOf(req);
    return update(req, res, async (loaded, now) => {
      const room = await mode.settle(loaded, now, token);
      if (!room) return null;
      const seat = mode.seatOf(room, token);
      if (!seat) return res.status(403).json({ error: 'you are not a player in this room' });
      const result = action(room, seat, now);
      if (!result.ok) return res.status(result.status).json({ error: result.error, room: mode.view(room, seat, now) });
      const next = result.room;
      if (next === room) return res.json(mode.view(room, seat, now));
      if (!(await store.replace(next))) return null;
      await mode.record(room, next, describe(room, next, seat, now), now);
      // Colors can swap on a rematch. Resolve the caller again after the change.
      return res.json(mode.view({ ...next, version: next.version + 1 }, mode.seatOf(next, token), now));
    });
  }

  function readiness(
    setReady: (room: R, seat: Seat, ready: boolean, game: number, now: number) => RoomResult<R>,
    describe: Describe<R, Seat>,
  ) {
    return safe((req, res) => {
      const { ready, game } = req.body ?? {};
      if (typeof ready !== 'boolean' || !Number.isSafeInteger(game) || game < 1)
        return res.status(400).json({ error: 'invalid readiness or game number' });
      return mutate(req, res, (room, seat, now) => setReady(room, seat, ready, game, now), describe);
    });
  }

  return { poll, joinRoom, mutate, readiness };
}
