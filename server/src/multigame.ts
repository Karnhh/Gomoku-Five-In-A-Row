// A 3–8 player online room, as pure functions: (room, seat, what, now) -> new room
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

import { CELLS, emptyBoard, isFull, isValidMove, winningLine } from '@gomoku/shared/rules';
import { MAX_PLAYERS, MIN_PLAYERS } from '@gomoku/shared/multi';
import { MULTI_CLOCK_MINUTES } from '@gomoku/shared/multiroom';
import type { MultiReason, MultiRoomView } from '@gomoku/shared/multiroom';
import type { Status } from '@gomoku/shared/room';
import { hashToken, tokenMatches } from './security.ts';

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
  /** last poll time of each spectator, keyed by their browser key */
  watchers?: Record<string, number>;
  /** epoch ms when the current game started */
  startedAt: number | null;
  /** epoch ms when the current turn started */
  turnStartedAt: number | null;
  /** number of the current game in this room, from 1 */
  game: number;
  /** bumped on every write; used for compare-and-swap */
  version: number;
  /** TTL index: quiet rooms are deleted after 24 h */
  updatedAt: Date;
}

/** A player or spectator who polled within this many ms counts as online. */
export const ONLINE_WINDOW_MS = 6000;
/** a player to move who has not polled for this long loses the turn… */
export const OFFLINE_SKIP_MS = 30_000;
/** …once the turn itself has waited this long */
export const TURN_GRACE_MS = 15_000;

/** Outcome of an action: the new room, or an HTTP status and a message saying why not. */
export type MultiResult = { ok: true; room: MultiRoom } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): MultiResult => ({ ok: false, status, error });
const done = (room: MultiRoom): MultiResult => ({ ok: true, room });

/** The seat `token` holds, or null for a spectator. */
export function seatOf(room: MultiRoom, token: string | undefined): number | null {
  if (!token) return null;
  for (let s = 1; s < room.tokens.length; s++) if (tokenMatches(room.tokens[s], token)) return s;
  return null;
}

/** How many seats are taken. */
export const joinedCount = (room: MultiRoom): number => room.tokens.filter((t, s) => s >= 1 && t !== '').length;

/** The board with each stone stored as its seat number. */
export function boardOf(room: MultiRoom): number[] {
  const b = emptyBoard();
  room.moves.forEach((cell, i) => {
    b[cell] = room.by[i];
  });
  return b;
}

/** The next seat after `from` that is still in the game (`from` itself if nobody else is). */
export function nextActive(room: MultiRoom, from: number): number {
  for (let k = 1; k <= room.players; k++) {
    const s = ((from - 1 + k) % room.players) + 1;
    if (!room.out.includes(s)) return s;
  }
  return from;
}

/** A new room for `players` seats, holding only its creator in seat 1. */
export function createMultiRoom(code: string, hostToken: string, players: number, now: number, minutes = 0): MultiRoom {
  const tokens = new Array<string>(players + 1).fill('');
  tokens[1] = hashToken(hostToken);
  const seen = new Array<number>(players + 1).fill(0);
  seen[1] = now;
  return {
    code,
    players,
    tokens,
    status: 'waiting',
    minutes,
    ready: [],
    moves: [],
    by: [],
    turn: 0,
    out: [],
    winner: null,
    reason: null,
    winLine: null,
    first: 1,
    seen,
    skipped: 0,
    startedAt: null,
    turnStartedAt: null,
    game: 1,
    version: 0,
    updatedAt: new Date(now),
  };
}

const freshClock = (room: MultiRoom) =>
  (room.minutes ?? 0) > 0
    ? Array.from({ length: room.players + 1 }, (_, seat) => (seat === 0 ? 0 : (room.minutes ?? 0) * 60_000))
    : undefined;

function remainingClock(room: MultiRoom, now: number): number[] | undefined {
  const clock = room.clock ?? freshClock(room);
  if (!clock || room.status !== 'playing' || room.turnStartedAt === null) return clock;
  const remaining = [...clock];
  remaining[room.turn] = Math.max(0, remaining[room.turn] - Math.max(0, now - room.turnStartedAt));
  return remaining;
}

const begin = (room: MultiRoom, now: number): MultiRoom => ({
  ...room,
  status: 'playing',
  clock: freshClock(room),
  ready: [],
  turn: room.first,
  startedAt: now,
  turnStartedAt: now,
});

/** Take the lowest empty seat. Joining never confirms readiness. */
export function joinMulti(room: MultiRoom, token: string, now: number): MultiResult {
  if (room.status !== 'waiting') return fail(409, 'the game has started');
  const seat = room.tokens.findIndex((t, s) => s >= 1 && t === '');
  if (seat < 1) return fail(409, 'room is full');
  const tokens = [...room.tokens];
  tokens[seat] = hashToken(token);
  const seen = [...room.seen];
  seen[seat] = now;
  return done({ ...room, tokens, seen });
}

/** Confirm or cancel for a specific round, keeping the previous result until everyone agrees. */
export function setMultiReady(room: MultiRoom, seat: number, ready: boolean, game: number, now: number): MultiResult {
  if (!room.tokens[seat]) return fail(403, 'you are not a player in this room');
  if (room.status === 'playing') return fail(409, 'the game has already started');
  const rematch = room.status === 'finished';
  if (game !== (rematch ? room.game + 1 : room.game)) return fail(409, 'wrong game number');
  const confirmed = room.ready ?? [];
  if (confirmed.includes(seat) === ready) return done(room);
  const next = { ...room, ready: ready ? [...confirmed, seat] : confirmed.filter((s) => s !== seat) };
  if (next.ready.length < room.players) return done(next);
  if (!rematch) return done(begin(next, now));
  return done(
    begin(
      {
        ...next,
        moves: [],
        by: [],
        out: [],
        winner: null,
        reason: null,
        winLine: null,
        first: (room.first % room.players) + 1,
        skipped: 0,
        game,
      },
      now,
    ),
  );
}

/** Seat 1 has not polled for OFFLINE_SKIP_MS (they may have closed the page). */
export const hostAway = (room: MultiRoom, now: number): boolean => now - room.seen[1] >= OFFLINE_SKIP_MS;

/**
 * Start before every seat is taken; the room shrinks to the players present.
 * Seat 1 may do it, or anyone seated once seat 1 has been away for a while.
 */
export function startMulti(room: MultiRoom, seat: number, now: number): MultiResult {
  if (room.status !== 'waiting') return fail(409, 'the game has already started');
  if (seat !== 1 && !hostAway(room, now)) return fail(403, 'only the player who created the room can start it');
  const n = joinedCount(room);
  if (n < MIN_PLAYERS) return fail(409, `at least ${MIN_PLAYERS} players are needed`);
  if (room.ready?.length !== n) return fail(409, 'all players must be ready');
  // seats fill from the lowest number and nobody leaves while waiting, so 1..n are the ones taken
  return done(
    begin({ ...room, players: n, tokens: room.tokens.slice(0, n + 1), seen: room.seen.slice(0, n + 1) }, now),
  );
}

/** Place a stone: checks the turn and the point, ends the game on five or a full board, else passes the turn on. */
export function moveMulti(room: MultiRoom, seat: number, cell: number, now: number): MultiResult {
  if (room.status !== 'playing') return fail(409, 'game is not in progress');
  if (room.turn !== seat) return fail(409, 'not your turn');
  const board = boardOf(room);
  if (!isValidMove(board, cell)) return fail(400, 'invalid move');
  board[cell] = seat;
  const clock = remainingClock(room, now);
  if (clock?.[seat] === 0) return fail(409, 'your time has run out');
  const base: MultiRoom = { ...room, clock, moves: [...room.moves, cell], by: [...room.by, seat], turnStartedAt: now };
  const line = winningLine(board, cell);
  if (line)
    return done({
      ...base,
      status: 'finished',
      winner: seat,
      reason: 'five',
      winLine: line,
      turn: 0,
      turnStartedAt: null,
    });
  if (isFull(board))
    return done({ ...base, status: 'finished', winner: 0, reason: 'draw', turn: 0, turnStartedAt: null });
  return done({ ...base, turn: nextActive(room, seat) });
}

/** Leave this game: stones stay, turns are skipped; the last one left wins. */
export function leaveMulti(room: MultiRoom, seat: number, now: number): MultiResult {
  if (room.status !== 'playing') return fail(409, 'game is not in progress');
  if (room.out.includes(seat)) return fail(409, 'you have already left this game');
  return done(removeSeat(room, seat, now, 'last'));
}

function removeSeat(room: MultiRoom, seat: number, now: number, reason: 'last' | 'time'): MultiRoom {
  const clock = remainingClock(room, now);
  const out = [...room.out, seat];
  const left = Array.from({ length: room.players }, (_, i) => i + 1).filter((s) => !out.includes(s));
  if (left.length === 1)
    return {
      ...room,
      clock,
      out,
      status: 'finished',
      winner: left[0],
      reason,
      winLine: null,
      turn: 0,
      turnStartedAt: null,
    };
  const next = { ...room, out };
  return room.turn === seat ? { ...next, clock, turn: nextActive(next, seat), turnStartedAt: now } : next;
}

export function expireMultiClock(room: MultiRoom, now: number): MultiRoom | null {
  return room.status === 'playing' && remainingClock(room, now)?.[room.turn] === 0
    ? removeSeat(room, room.turn, now, 'time')
    : null;
}

/** Seat s is taken and polled within ONLINE_WINDOW_MS. */
const isOnline = (room: MultiRoom, s: number, now: number) =>
  room.tokens[s] !== '' && now - room.seen[s] < ONLINE_WINDOW_MS;

/**
 * Pass the turn of a player to move who has been offline for OFFLINE_SKIP_MS,
 * once their turn has waited TURN_GRACE_MS, as long as somebody else in the game
 * is online. One turn at a time: the next player gets the same grace. Returns
 * the new room and the seat skipped, or null if nothing changed.
 */
export function skipOffline(room: MultiRoom, now: number): { room: MultiRoom; skipped: number[] } | null {
  if (room.status !== 'playing' || (room.minutes ?? 0) > 0) return null;
  const turn = room.turn;
  if (now - room.seen[turn] < OFFLINE_SKIP_MS) return null;
  if (now - (room.turnStartedAt ?? 0) < TURN_GRACE_MS) return null;
  const others = Array.from({ length: room.players }, (_, i) => i + 1).filter(
    (s) => s !== turn && !room.out.includes(s),
  );
  if (!others.some((s) => isOnline(room, s, now))) return null;
  return {
    room: { ...room, turn: nextActive(room, turn), turnStartedAt: now, skipped: room.skipped + 1 },
    skipped: [turn],
  };
}

/** Older clients can opt into the next game, just like confirming through /ready. */
export function newGameMulti(room: MultiRoom, seat: number, now: number): MultiResult {
  if (room.status !== 'finished') return fail(409, 'game is still in progress');
  return setMultiReady(room, seat, true, room.game + 1, now);
}

/** Spectators who polled recently. */
export function spectatorCountMulti(room: MultiRoom, now: number): number {
  let n = 0;
  for (const at of Object.values(room.watchers ?? {})) if (now - at < ONLINE_WINDOW_MS) n++;
  return n;
}

/** What a client may see: everything except the tokens. */
export function multiView(room: MultiRoom, you: number | null, now: number): MultiRoomView {
  const seats = Array.from({ length: room.players + 1 }, (_, s) => s);
  return {
    code: room.code,
    status: room.status,
    ready: room.ready ?? [],
    players: room.players,
    you,
    host: 1,
    moves: room.moves,
    by: room.by,
    turn: room.turn,
    out: room.out,
    winner: room.winner,
    reason: room.reason,
    winLine: room.winLine,
    first: room.first,
    joined: seats.map((s) => s >= 1 && room.tokens[s] !== ''),
    hostAway: room.status === 'waiting' && hostAway(room, now),
    online: seats.map((s) => s >= 1 && isOnline(room, s, now)),
    skipped: room.skipped,
    spectators: spectatorCountMulti(room, now),
    game: room.game,
    version: room.version,
    clock: remainingClock(room, now) ?? null,
  };
}

/** True if a request's `cell` is a whole number on the board. */
export const validCell = (cell: unknown): cell is number =>
  typeof cell === 'number' && Number.isInteger(cell) && cell >= 0 && cell < CELLS;
/** True if a request's `players` is a whole number from 3 to 8. */
export const validPlayers = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= MIN_PLAYERS && n <= MAX_PLAYERS;

export const validMultiMinutes = (minutes: unknown): minutes is number =>
  MULTI_CLOCK_MINUTES.some((option) => option === minutes);
