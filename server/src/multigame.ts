// A 3–8 player online room, as pure functions: (room, who and when, what) -> new room
// or an error, like game.ts for two players. Timed-out seats stop taking turns.
//
//   - Seats 1..n move in turn. Seat 1 created the room.
//   - A full room starts once every player confirms. With at least 3 players, all
//     ready, seat 1 can start early (the room shrinks to the players present).
//     If seat 1 has been away for OFFLINE_SKIP_MS, anyone seated may do it instead.
//   - A player may leave: their stones stay and their turns are skipped. When one
//     player is left, they win.
//   - A player who has been offline for OFFLINE_SKIP_MS loses their turn once it has
//     waited TURN_GRACE_MS, so one closed tab cannot stall everyone, yet a player
//     who just stepped away (to send the code, say) gets a moment to come back.
//   - Every seat confirms again for the next game; the first mover moves round one seat.

import { isValidMove } from '@gomoku/shared/rules';
import { MIN_PLAYERS, boardFromSeats, nextActiveSeat, outcomeAfter } from '@gomoku/shared/multi';
import type { MultiReason, MultiRoomView } from '@gomoku/shared/multiroom';
import { ONLINE_WINDOW_MS } from '@gomoku/shared/room';
import type { Status } from '@gomoku/shared/room';
import { MINUTE_MS, SECOND_MS, timeLeft } from '@gomoku/shared/time';
import { spectatorCount } from './game.ts';
import { confirmedWith, conflict, done, forbidden, invalid } from './roomResult.ts';
import type { Act, Readiness, RoomResult } from './roomResult.ts';
import { STALE, changed, isStale } from './stale.ts';
import type { Since } from './stale.ts';
import { hashToken, tokenMatches } from './tokens.ts';

/** A 3–8 player room as stored in the database (one document in the `multirooms` collection). */
export interface MultiRoom {
  /** five characters; unique across two-player and 3–8 player rooms */
  code: string;
  /** Stable for the lifetime of this room. Absent on rooms created before this field existed. */
  roomId?: string;
  /** number of seats (shrinks to the players present if the game is started early) */
  players: number;
  /** tokens[s] = SHA-256 hash of seat s's secret token, '' while empty (index 0 unused) */
  tokens: string[];
  status: Status;
  /** Thinking time per seat, in minutes. Old rooms are untimed. */
  minutes?: number;
  /** Banked clock at the start of the current turn, indexed by seat. */
  clock?: number[];
  /** Seats confirmed for the upcoming game. Older rooms start with no confirmations. */
  ready?: number[];
  /** cells in the order played */
  moves: number[];
  /** seat that placed each move */
  by: number[];
  /** seat to move, 0 while waiting */
  turn: number;
  /** seats that left this game */
  out: number[];
  /** seat that won, 0 for a draw, null while the game goes on */
  winner: number | null;
  /** how the game ended; null while it goes on */
  reason: MultiReason | null;
  /** the five (or more) stones that won, for highlighting */
  winLine: number[] | null;
  /** seat that moved first in this game */
  first: number;
  /** last poll of each seat (index 0 unused) */
  seen: number[];
  /** turns passed in this game because the player was offline */
  skipped: number;
  /** last poll time of each spectator, keyed by a hash of their browser key */
  watchers?: Record<string, number>;
  /** epoch ms when the current game started */
  startedAt: number | null;
  /** epoch ms when the current turn started */
  turnStartedAt: number | null;
  /** number of the current game in this room, from 1 */
  game: number;
  /** Advances with player polls only. Internal to storage, independent of the public game version. */
  pollVersion?: number;
  /** Advances with game writes. */
  version: number;
  /** what an act has to have seen to count */
  since?: Since;
  /** TTL index: quiet rooms are deleted after 24 h */
  updatedAt: Date;
}

/** a player to move who has not polled for this long loses the turn… */
export const OFFLINE_SKIP_MS = 30 * SECOND_MS;
/** …once the turn itself has waited this long */
export const TURN_GRACE_MS = 15 * SECOND_MS;

/** The room after an act, or why the act is refused. */
export type MultiResult = RoomResult<MultiRoom>;

/** The seat of the player who created the room. */
const HOST = 1;
/** Whose turn it is while no game goes on. */
const NOBODY = 0;

const NOT_PLAYING = conflict('game is not in progress');

/** Does somebody sit there? */
const isTaken = (room: MultiRoom, seat: number): boolean => seat >= HOST && room.tokens[seat] !== '';
/** Every seat of the room, from 1 on. */
const seatsOf = ({ players }: MultiRoom): number[] => Array.from({ length: players }, (_, i) => i + HOST);
/** Does the room play with clocks? */
const isTimed = ({ minutes = 0 }: MultiRoom): boolean => minutes > 0;

/** The seat `token` holds, or null for a spectator. */
export const seatOf = (room: MultiRoom, token: string | undefined): number | null =>
  seatsOf(room).find((seat) => tokenMatches(room.tokens[seat], token)) ?? null;

/** How many seats are taken. */
const joinedCount = (room: MultiRoom): number => seatsOf(room).filter((seat) => isTaken(room, seat)).length;

/** The board with each stone stored as its seat number. */
export const boardOf = (room: MultiRoom): number[] => boardFromSeats(room.moves, room.by);

/** The room with the turn passed on from a seat. */
const passTurn = (room: MultiRoom, from: number, now: number): MultiRoom => ({
  ...room,
  turn: nextActiveSeat(from, room.players, room.out),
  since: changed(room, 'turn'),
  turnStartedAt: now,
});

/** The state every game of a room starts from. */
const FRESH_GAME = {
  moves: [],
  by: [],
  out: [],
  winner: null,
  reason: null,
  winLine: null,
  skipped: 0,
} satisfies Partial<MultiRoom>;

/** What the creator of a room decides, and the seat token the server gave them. */
export interface NewMultiRoom {
  code: string;
  hostToken: string;
  players: number;
  minutes?: number;
}

/** A list indexed by seat (index 0 unused) with a value for the host only. */
const hostOnly = <T>(players: number, host: T, others: T): T[] => {
  const list = new Array<T>(players + 1).fill(others);
  list[HOST] = host;
  return list;
};

/** A new room holding only its creator. */
export function createMultiRoom({ code, hostToken, players, minutes = 0 }: NewMultiRoom, now: number): MultiRoom {
  return {
    ...FRESH_GAME,
    code,
    players,
    tokens: hostOnly(players, hashToken(hostToken), ''),
    status: 'waiting',
    minutes,
    ready: [],
    turn: NOBODY,
    first: HOST,
    seen: hostOnly(players, now, 0),
    startedAt: null,
    turnStartedAt: null,
    game: 1,
    version: 0,
    updatedAt: new Date(now),
  };
}

/** The full thinking time of every seat (index 0 unused), or undefined without a clock. */
function freshClock(room: MultiRoom): number[] | undefined {
  if (!isTimed(room)) return undefined;
  const ms = (room.minutes ?? 0) * MINUTE_MS;
  return [0, ...seatsOf(room).map(() => ms)];
}

/** Time left right now for every seat (index 0 unused), or undefined without a clock. */
function remainingClock(room: MultiRoom, now: number): number[] | undefined {
  const clock = room.clock ?? freshClock(room);
  if (!clock || room.status !== 'playing' || room.turnStartedAt === null) return clock;
  const { turn, turnStartedAt } = room;
  return clock.map((ms, seat) => (seat === turn ? timeLeft(ms, turnStartedAt, now) : ms));
}

/** The room with its next game started: full clocks, and the first mover to move. */
const begin = (room: MultiRoom, now: number): MultiRoom => ({
  ...room,
  status: 'playing',
  clock: freshClock(room),
  ready: [],
  turn: room.first,
  since: changed(room, 'game', 'turn'),
  startedAt: now,
  turnStartedAt: now,
});

/** What a game leaves behind when it ends. */
interface Ending {
  /** 0 = draw */
  winner: number;
  reason: MultiReason;
  winLine?: number[];
}

/** The room with its game over. */
const finished = (room: MultiRoom, { winner, reason, winLine }: Ending): MultiRoom => ({
  ...room,
  status: 'finished',
  winner,
  reason,
  winLine: winLine ?? null,
  turn: NOBODY,
  turnStartedAt: null,
});

/** Take the lowest empty seat. Joining never confirms readiness. */
export function joinMulti(room: MultiRoom, token: string, now: number): MultiResult {
  if (room.status !== 'waiting') return conflict('the game has started');
  const free = seatsOf(room).find((seat) => !isTaken(room, seat));
  if (!free) return conflict('room is full');
  const tokens = [...room.tokens];
  tokens[free] = hashToken(token);
  const seen = [...room.seen];
  seen[free] = now;
  return done({ ...room, tokens, seen });
}

/** Confirm or cancel for a specific round, keeping the previous result until everyone agrees. */
export function setMultiReady(room: MultiRoom, { seat, now }: Act, { ready, game }: Readiness): MultiResult {
  if (!room.tokens[seat]) return forbidden('you are not a player in this room');
  if (room.status === 'playing') return conflict('the game has already started');
  const rematch = room.status === 'finished';
  if (game !== (rematch ? room.game + 1 : room.game)) return conflict('wrong game number');
  const confirmed = room.ready ?? [];
  if (confirmed.includes(seat) === ready) return done(room);
  const next = { ...room, ready: confirmedWith(confirmed, seat, ready) };
  if (next.ready.length < room.players) return done(next);
  if (!rematch) return done(begin(next, now));
  // the first mover moves round one seat
  const first = (room.first % room.players) + 1;
  return done(begin({ ...next, ...FRESH_GAME, first, game }, now));
}

/** The host has not polled for OFFLINE_SKIP_MS (they may have closed the page). */
const hostAway = (room: MultiRoom, now: number): boolean => now - room.seen[HOST] >= OFFLINE_SKIP_MS;

/**
 * Start before every seat is taken; the room shrinks to the players present.
 * The host may do it, or anyone seated once the host has been away for a while.
 */
export function startMulti(room: MultiRoom, { seat, now }: Act): MultiResult {
  if (room.status !== 'waiting') return conflict('the game has already started');
  if (seat !== HOST && !hostAway(room, now)) return forbidden('only the player who created the room can start it');
  const players = joinedCount(room);
  if (players < MIN_PLAYERS) return conflict(`at least ${MIN_PLAYERS} players are needed`);
  if (room.ready?.length !== players) return conflict('all players must be ready');
  // seats fill from the lowest number and nobody leaves while waiting, so 1..players are the ones taken
  const present = <T>(bySeat: T[]): T[] => bySeat.slice(0, players + 1);
  return done(begin({ ...room, players, tokens: present(room.tokens), seen: present(room.seen) }, now));
}

/** Place a stone: checks the turn and the point, ends the game on five or a full board, else passes the turn on. */
export function moveMulti(room: MultiRoom, act: Act, cell: unknown): MultiResult {
  if (room.status !== 'playing') return NOT_PLAYING;
  const { seat, now } = act;
  if (room.turn !== seat) return conflict('not your turn');
  if (isStale(act, room, 'turn')) return STALE;
  const board = boardOf(room);
  if (!isValidMove(board, cell)) return invalid('invalid move');
  board[cell] = seat;
  const clock = remainingClock(room, now);
  if (clock?.[seat] === 0) return conflict('your time has run out');
  const moved = { ...room, clock, moves: [...room.moves, cell], by: [...room.by, seat] };
  const outcome = outcomeAfter(board, cell);
  if (outcome?.kind === 'five') return done(finished(moved, { winner: seat, reason: 'five', winLine: outcome.line }));
  if (outcome?.kind === 'draw') return done(finished(moved, { winner: NOBODY, reason: 'draw' }));
  return done(passTurn(moved, seat, now));
}

/** Leave this game: stones stay, turns are skipped; the last one left wins. */
export function leaveMulti(room: MultiRoom, act: Act): MultiResult {
  if (room.status !== 'playing') return NOT_PLAYING;
  if (room.out.includes(act.seat)) return conflict('you have already left this game');
  if (isStale(act, room, 'game')) return STALE;
  return done(removeSeat(room, act, 'last'));
}

/** `reason` is why the game ends if only one player stays. */
function removeSeat(room: MultiRoom, { seat, now }: Act, reason: 'last' | 'time'): MultiRoom {
  const next = { ...room, out: [...room.out, seat] };
  const clock = remainingClock(room, now);
  const left = seatsOf(room).filter((other) => !next.out.includes(other));
  if (left.length === 1) return finished({ ...next, clock }, { winner: left[0], reason });
  return room.turn === seat ? passTurn({ ...next, clock }, seat, now) : next;
}

/** When the time of the player to move is up, or null if no clock is running. */
function timeUpAt(room: MultiRoom): number | null {
  const clock = room.clock ?? freshClock(room);
  if (!clock || room.status !== 'playing' || room.turnStartedAt === null) return null;
  return room.turnStartedAt + clock[room.turn];
}

/** A player whose time was up: when that was, and the room without them. */
interface Expiry {
  seat: number;
  at: number;
  room: MultiRoom;
}

/**
 * Everybody whose time was up by now, one after the other. The next clock runs from the moment the one before it ended,
 * not from when somebody looked: the same game ends alike whether it is looked at every second or after an hour.
 */
export function expireClocks(room: MultiRoom, now: number): Expiry[] {
  const expired: Expiry[] = [];
  let current = room;
  for (let at = timeUpAt(current); at !== null && at <= now; at = timeUpAt(current)) {
    const seat = current.turn;
    current = removeSeat(current, { seat, now: at }, 'time');
    expired.push({ seat, at, room: current });
  }
  return expired;
}

/** The seat is taken and polled within ONLINE_WINDOW_MS. */
const isOnline = (room: MultiRoom, seat: number, now: number): boolean =>
  isTaken(room, seat) && now - room.seen[seat] < ONLINE_WINDOW_MS;

/**
 * Pass the turn of a player to move who has been offline for OFFLINE_SKIP_MS,
 * once their turn has waited TURN_GRACE_MS, as long as somebody else in the game
 * is online. One turn at a time: the next player gets the same grace. Returns
 * null if the turn stays.
 */
export function skipOffline(room: MultiRoom, now: number): MultiRoom | null {
  const { turn, status, turnStartedAt, skipped } = room;
  if (status !== 'playing' || isTimed(room)) return null;
  if (now - room.seen[turn] < OFFLINE_SKIP_MS || now - (turnStartedAt ?? 0) < TURN_GRACE_MS) return null;
  const others = seatsOf(room).filter((seat) => seat !== turn && !room.out.includes(seat));
  if (!others.some((seat) => isOnline(room, seat, now))) return null;
  return { ...passTurn(room, turn, now), skipped: skipped + 1 };
}

/** The room with a sign of life from one seat. */
export const seenNow = (room: MultiRoom, { seat, now }: Act): MultiRoom => ({
  ...room,
  seen: room.seen.map((at, other) => (other === seat ? Math.max(now, at) : at)),
});

/** Older clients can opt into the next game, just like confirming through /ready. */
export function newGameMulti(room: MultiRoom, act: Act): MultiResult {
  if (room.status !== 'finished') return conflict('game is still in progress');
  return setMultiReady(room, act, { ready: true, game: room.game + 1 });
}

/** What a client may see: everything except the tokens. */
export function multiView(room: MultiRoom, you: number | null, now: number): MultiRoomView {
  const { code, status, players, moves, by, turn, out, winner, reason, winLine, first, skipped, game, version } = room;
  const bySeat = [NOBODY, ...seatsOf(room)];
  return {
    code,
    status,
    players,
    moves,
    by,
    turn,
    out,
    winner,
    reason,
    winLine,
    first,
    skipped,
    game,
    version,
    ready: room.ready ?? [],
    you,
    host: HOST,
    joined: bySeat.map((seat) => isTaken(room, seat)),
    hostAway: status === 'waiting' && hostAway(room, now),
    online: bySeat.map((seat) => isOnline(room, seat, now)),
    spectators: spectatorCount(room, now),
    clock: remainingClock(room, now) ?? null,
  };
}
