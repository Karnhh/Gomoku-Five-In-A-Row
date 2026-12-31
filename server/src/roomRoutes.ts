// The HTTP routes of a kind of room. What a room is and what can be done in it is up to its mode (rooms.ts for
// two players, multirooms.ts for more); here every request loads the room, applies one pure function of the mode,
// and writes the result back with compare-and-swap, so two requests at once can never both win.
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { MAX_PLAYERS } from '@gomoku/shared/multi';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { RoomView } from '@gomoku/shared/room';
import { checkCode, codeOf, roomNotFound, safe, tokenOf } from './http.ts';
import type { Finish, LogEvent } from './log.ts';
import { trackPlayer, trackSpectator } from './presence.ts';
import { RATE_RULES, limit } from './rateLimits.ts';
import type { RateLimiter } from './rateLimits.ts';
import { newCode } from './roomCodes.ts';
import type { RoomKind } from './roomCodes.ts';
import { invalid } from './roomResult.ts';
import type { Act, Change, Failure, Readiness, RoomResult } from './roomResult.ts';
import { HTTP } from './status.ts';
import type { LiveRoom, RoomStore } from './store.ts';
import { isClientKey, newToken } from './tokens.ts';

/** What a browser sent, not checked yet. */
type Body = Readonly<Record<string, unknown>>;

/** Something a player can do: what it does to the room, and what of it goes to the log. */
export interface Action<R, Seat> {
  apply: (room: R, act: Act<Seat>) => RoomResult<R>;
  events: (change: Change<R>, act: Act<Seat>) => LogEvent[];
}

/** Turns a request's body into an action, or says what is wrong with it. */
export type ReadAction<R, Seat> = (body: Body) => Action<R, Seat> | Failure;

/** A room to create, as the first player wants it. */
interface Plan<R, Seat> {
  room: (code: string, hostToken: string, now: number) => R;
  event: (room: R, act: Act<Seat>) => LogEvent;
}

/** What differs between the kinds of room. */
export interface RoomMode<R, Seat> {
  kind: RoomKind;
  /** what a seat is called in replies */
  seatName: 'color' | 'seat';
  load: (store: RoomStore, code: string) => Promise<R | null>;
  /** The seat a token holds, or null for a spectator. */
  seatOf: (room: R, token: string | undefined) => Seat | null;
  view: (room: R, seat: Seat | null, now: number) => RoomView | MultiRoomView;
  plan: (body: Body) => Plan<R, Seat> | Failure;
  join: (room: R, token: string, now: number) => RoomResult<R>;
  joinEvent: (room: R, act: Act<Seat>) => LogEvent;
  /** The room with a player seen who acts without having polled. */
  noteSeen: (room: R, act: Act<Seat>) => R;
  /** What time alone has done to the room by now and when the last of it happened, or null if nothing. */
  overdue: (room: R, now: number) => { room: R; events: LogEvent[]; at: number } | null;
  /** What to write if the change ended a game, or null. */
  finish: (change: Change<R>, now: number) => Finish | null;
  /** By the last part of their address. */
  actions: Readonly<Record<string, ReadAction<R, Seat>>>;
}

/** What the routes need from the app. */
export interface RoomServices {
  store: RoomStore;
  clock: () => number;
  limiter: RateLimiter;
}

/**
 * How often a change is tried. Everybody in a room may join, confirm or leave at the same moment; one
 * of them is written at a time, and the others look at the room again.
 */
const ATTEMPTS = MAX_PLAYERS;
/** How many codes are tried for a new room before giving up: almost all are free. */
const CODE_ATTEMPTS = 5;

/** The version of the room that a page says it has on screen, if it does. */
const versionIn = ({ version }: Body): number | undefined =>
  typeof version === 'number' && Number.isSafeInteger(version) ? version : undefined;

/** Was a request refused before any room was looked at? */
const isFailure = (result: object): result is Failure => 'error' in result;

/** The action behind /ready, in both kinds of room. */
export const readiness =
  <R, Seat>(
    setReady: (room: R, act: Act<Seat>, wish: Readiness) => RoomResult<R>,
    events: Action<R, Seat>['events'],
  ): ReadAction<R, Seat> =>
  ({ ready, game }) => {
    if (typeof ready !== 'boolean' || typeof game !== 'number' || !Number.isSafeInteger(game) || game < 1) {
      return invalid('invalid readiness or game number');
    }
    return { apply: (room, act) => setReady(room, act, { ready, game }), events };
  };

/** The routes of one kind of room. */
export class RoomRoutes<R extends LiveRoom, Seat extends number> {
  private readonly mode: RoomMode<R, Seat>;
  private readonly store: RoomStore;
  private readonly clock: () => number;
  private readonly limiter: RateLimiter;

  constructor(mode: RoomMode<R, Seat>, { store, clock, limiter }: RoomServices) {
    this.mode = mode;
    this.store = store;
    this.clock = clock;
    this.limiter = limiter;
  }

  /** Create, join, read (polled every second by players and spectators), and the mode's own actions. */
  router(): Router {
    const router = Router();
    router.param('code', checkCode(this.limiter));
    router.post(
      '/',
      limit(this.limiter, RATE_RULES.create),
      safe((req, res) => this.create(req, res)),
    );
    router.get(
      '/:code',
      safe((req, res) => this.poll(req, res)),
    );
    router.post(
      '/:code/join',
      safe((req, res) => this.join(req, res)),
    );
    for (const [name, read] of Object.entries(this.mode.actions)) {
      router.post(
        `/:code/${name}`,
        safe((req, res) => this.act(req, res, read)),
      );
    }
    return router;
  }

  /** POST /: a new room, under the first code that is free. */
  private async create(req: Request, res: Response): Promise<Response> {
    const { kind, plan, seatOf, seatName } = this.mode;
    const planned = plan(req.body ?? {});
    if (isFailure(planned)) return res.status(planned.status).json({ error: planned.error });
    const token = newToken();
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
      const now = this.clock();
      const room = { ...planned.room(newCode(kind), token, now), roomId: randomUUID() };
      const seat = seatOf(room, token);
      if (seat === null || !(await this.store.insert(room))) continue;
      await this.log([planned.event(room, { seat, now })]);
      return res.status(HTTP.created).json({ code: room.code, token, [seatName]: seat });
    }
    return res.status(HTTP.unavailable).json({ error: 'could not allocate a room code' });
  }

  /**
   * GET /:code. Presence is part of the decision to skip a turn. If the decision loses
   * a race with a returning player, retry() recalculates from a new snapshot.
   */
  private poll(req: Request, res: Response): Promise<Response> {
    const { seatOf, view } = this.mode;
    const key = tokenOf(req);
    return this.retry(req, res, async (loaded, now) => {
      const seat = seatOf(loaded, key);
      const room = await this.settle(seat ? await trackPlayer(this.store, loaded, { seat, now }) : loaded, now);
      if (!room) return null;
      return res.json(view(seat ? room : await trackSpectator(this.store, room, { key, now }), seat, now));
    });
  }

  /** POST /:code/join: a seat, or a place among the spectators. */
  private join(req: Request, res: Response): Promise<Response> {
    const { seatOf, seatName, join, joinEvent } = this.mode;
    // A browser can repeat a lost join with its original key and recover the same seat.
    const offered = tokenOf(req);
    return this.retry(req, res, async (room, now) => {
      const mine = seatOf(room, offered);
      if (mine) return res.json({ token: offered, [seatName]: mine });
      const token = isClientKey(offered) ? offered : newToken();
      const result = join(room, token, now);
      const seat = result.ok ? seatOf(result.room, token) : null;
      if (!result.ok || !seat) return res.json({ spectator: true });
      const joined = await this.save(
        { before: room, after: result.room },
        [joinEvent(result.room, { seat, now })],
        now,
      );
      return joined && res.json({ token, [seatName]: seat });
    });
  }

  /** POST /:code/<action>: something that only a player may do. */
  private act(req: Request, res: Response, read: ReadAction<R, Seat>): Promise<Response> | Response {
    const { seatOf, view, noteSeen } = this.mode;
    const body: Body = req.body ?? {};
    const action = read(body);
    if (isFailure(action)) return res.status(action.status).json({ error: action.error });
    const token = tokenOf(req);
    const saw = versionIn(body);
    return this.retry(req, res, async (loaded, now) => {
      const seat = seatOf(loaded, token);
      const room = await this.settle(seat ? noteSeen(loaded, { seat, now }) : loaded, now);
      if (!room) return null;
      if (!seat) return res.status(HTTP.forbidden).json({ error: 'you are not a player in this room' });
      const act = { seat, now, saw };
      const result = action.apply(room, act);
      if (!result.ok) return res.status(result.status).json({ error: result.error, room: view(room, seat, now) });
      if (result.room === room) return res.json(view(room, seat, now));
      const change = { before: room, after: result.room };
      const saved = await this.save(change, action.events(change, act), now);
      // Colors can swap on a rematch. Resolve the caller again after the change.
      return saved && res.json(view(saved, seatOf(saved, token), now));
    });
  }

  /**
   * Answers a request about a room. Null means that another request got in between: look at the room again. If that was
   * only somebody's sign of life, the game is still the same and the request counts from when it arrived: a move that came
   * in time is not late because it had to be written twice. After a change in the game the clock is looked at again too.
   */
  private async retry(
    req: Request,
    res: Response,
    answer: (room: R, now: number) => Promise<Response | null>,
  ): Promise<Response> {
    const code = codeOf(req);
    let now = this.clock();
    let version: number | undefined;
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const room = await this.mode.load(this.store, code);
      if (!room) return roomNotFound(this.limiter, req, res);
      if (version !== undefined && version !== room.version) now = this.clock();
      ({ version } = room);
      const response = await answer(room, now);
      if (response) return response;
    }
    return res.status(HTTP.conflict).json({ error: 'conflict, try again' });
  }

  /** Writes what time alone has done to the room, so every later read sees it. Null if another request was faster. */
  private async settle(room: R, now: number): Promise<R | null> {
    const overdue = this.mode.overdue(room, now);
    return overdue ? this.save({ before: room, after: overdue.room }, overdue.events, overdue.at) : room;
  }

  /** Writes a change that happened at `now`, and its events. Null if another request was faster, else the stored room. */
  private async save(change: Change<R>, events: LogEvent[], now: number): Promise<R | null> {
    const { after } = change;
    if (!(await this.store.replace(after))) return null;
    await this.log(events, this.mode.finish(change, now));
    return { ...after, version: after.version + 1 };
  }

  /** Logging must never break a game, so failures are only reported. */
  private async log(events: LogEvent[], finish: Finish | null = null): Promise<void> {
    try {
      for (const event of finish ? [...events, finish.event] : events) await this.store.log(event);
      if (finish) await this.store.saveGame(finish.game);
    } catch {
      console.error('log write failed');
    }
  }
}
