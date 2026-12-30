// Room state and every rule of a two-player online game, as pure functions:
// (room, who and when, what) -> new room or an error. No database, no HTTP,
// so all of it is unit-tested directly. The server is the only judge:
// whose turn it is, whether a point is free, who won and whose clock ran out.

import { isWholeBetween } from '@gomoku/shared/check';
import {
  BLACK,
  PLAYERS,
  WHITE,
  boardFromMoves,
  isFull,
  isValidMove,
  other,
  playerAfter,
  winningLine,
} from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { ONLINE_WINDOW_MS, PAUSE_SECONDS } from '@gomoku/shared/room';
import type { First, PauseView, Reason, RoomView, Status } from '@gomoku/shared/room';
import { MINUTE_MS, SECOND_MS, timeLeft } from '@gomoku/shared/time';
import { confirmedWith, conflict, done, forbidden, invalid } from './roomResult.ts';
import type { Act, Failure, Readiness, RoomResult } from './roomResult.ts';
import { STALE, changed, isStale } from './stale.ts';
import type { Since } from './stale.ts';
import { hashToken, tokenMatches } from './tokens.ts';

/** A two-player room as stored in the database (one document in the `rooms` collection). */
export interface Room {
  /** five characters, shared with the friend who joins */
  code: string;
  /** Stable for the lifetime of this room. Absent on rooms created before this field existed. */
  roomId?: string;
  /** SHA-256 hash of each color's secret seat token ('' while the seat is empty) */
  tokens: { 1: string; 2: string };
  /** Colors that confirmed the start. Rooms saved before this field existed start with no confirmations. */
  ready?: Player[];
  /** thinking time per player in minutes; 0 = no clock */
  minutes: number;
  /** cells in the order played; black always plays first */
  moves: number[];
  status: Status;
  /** 0 = draw */
  winner: Player | 0 | null;
  /** how the game ended; null while it goes on */
  reason: Reason | null;
  /** the five (or more) stones that won, for highlighting */
  winLine: number[] | null;
  /** ms left for [black, white] as of turnStartedAt */
  clock: [number, number];
  /** epoch ms when both players confirmed the start or agreed to a rematch */
  startedAt?: number | null;
  /** epoch ms when the side to move started thinking */
  turnStartedAt: number | null;
  /** color that asked to take back its last move */
  undoBy: Player | null;
  /** color that asked for another game */
  rematchBy: Player | null;
  /** last time each color polled, for the "opponent online" dot */
  seen: { 1: number; 2: number };
  /** a time-out request, or a running time-out (see pauseState) */
  pause?: Pause | null;
  /** last poll time of each spectator, keyed by a hash of their browser key */
  watchers?: Record<string, number>;
  /** counts games played in this room (colors swap on a rematch) */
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

/** A time-out as stored in the room. */
interface Pause {
  /** color that asked */
  by: Player;
  /** length asked for, see PAUSE_SECONDS */
  seconds: number;
  /** when it was asked for */
  askedAt: number;
  /** when the game resumes; null until the opponent agrees */
  until: number | null;
}

/** how long the opponent has to answer a time-out request */
const PAUSE_ANSWER_MS = 5 * SECOND_MS;

/** 'asked' = waiting for an answer, 'on' = the game is paused, 'none' = neither (or it has lapsed) */
export function pauseState(room: Room, now: number): 'none' | 'asked' | 'on' {
  if (!room.pause || room.status !== 'playing') return 'none';
  const { askedAt, until } = room.pause;
  if (until === null) return now - askedAt < PAUSE_ANSWER_MS ? 'asked' : 'none';
  return now < until ? 'on' : 'none';
}

/** The room after an act, or why the act is refused. */
export type Result = RoomResult<Room>;
type ColorAct = Act<Player>;

const NOT_PLAYING = conflict('game is not in progress');
const PAUSED = conflict('the game is paused');

/** Color to move. */
export const turnOf = (room: Room): Player => playerAfter(room.moves.length);

/** The color whose seat `token` holds, or null for a spectator. */
export const colorOf = (room: Room, token: string | undefined): Player | null =>
  PLAYERS.find((color) => tokenMatches(room.tokens[color], token)) ?? null;

/** Does somebody sit there? */
const isTaken = (room: Room, color: Player): boolean => room.tokens[color] !== '';

/** The state every game of a room starts from. */
function freshGame(minutes: number) {
  const ms = minutes * MINUTE_MS;
  return {
    moves: [],
    winner: null,
    reason: null,
    winLine: null,
    clock: [ms, ms],
    undoBy: null,
    rematchBy: null,
    pause: null,
  } satisfies Partial<Room>;
}

/** What the creator of a room decides, and the seat token the server gave them. */
export interface NewRoom {
  code: string;
  hostToken: string;
  /** decides the creator's color */
  first: First;
  minutes: number;
}

/** The creator's color. `chance` lies between 0 and 1 and decides a random one. */
function hostColor(first: First, chance: number): Player {
  if (first === 'random') return chance < 1 / PLAYERS.length ? BLACK : WHITE;
  return first === 'me' ? BLACK : WHITE;
}

/** A new room holding only its creator. `chance` decides a random color, so tests can fix it. */
export function createRoom({ code, hostToken, first, minutes }: NewRoom, now: number, chance = Math.random()): Room {
  const host = hostColor(first, chance);
  return {
    ...freshGame(minutes),
    code,
    tokens: { [BLACK]: '', [WHITE]: '', [host]: hashToken(hostToken) },
    ready: [],
    minutes,
    status: 'waiting',
    startedAt: null,
    turnStartedAt: null,
    seen: { [BLACK]: 0, [WHITE]: 0, [host]: now },
    game: 1,
    version: 0,
    updatedAt: new Date(now),
  };
}

/** Reserve the empty seat. A full room can still be waiting for confirmations. */
export function join(room: Room, token: string, now: number): Result {
  const seat = PLAYERS.find((color) => !isTaken(room, color));
  if (room.status !== 'waiting' || !seat) return conflict('room is full');
  return done({
    ...room,
    tokens: { ...room.tokens, [seat]: hashToken(token) },
    seen: { ...room.seen, [seat]: now },
  });
}

/** Leaving can withdraw only your own request. Accepting still requires the rematch endpoint. */
const withdrawRematch = (room: Room, color: Player): Result =>
  done(room.rematchBy === color ? { ...room, rematchBy: null } : room);

/** Only the second distinct confirmation starts the game and the first turn's clock. */
export function setReady(room: Room, { seat, now }: ColorAct, { ready, game }: Readiness): Result {
  if (room.status === 'finished' && !ready && game === room.game + 1) return withdrawRematch(room, seat);
  if (room.status !== 'waiting' || room.game !== game) return conflict('not waiting for this game');
  if (!isTaken(room, seat)) return forbidden('seat is empty');
  const confirmed = room.ready ?? [];
  if (confirmed.includes(seat) === ready) return done(room);
  const seen = { ...room.seen, [seat]: Math.max(room.seen[seat], now) };
  if (ready && isTaken(room, other(seat)) && confirmed.includes(other(seat))) {
    const since = changed(room, 'game', 'turn');
    return done({ ...room, seen, since, ready: [], status: 'playing', startedAt: now, turnStartedAt: now });
  }
  return done({ ...room, seen, ready: confirmedWith(confirmed, seat, ready) });
}

/** Time left right now for [black, white]. */
export function remaining(room: Room, now: number): [number, number] {
  const [black, white] = room.clock;
  if (room.status !== 'playing' || room.minutes === 0 || room.turnStartedAt === null) return [black, white];
  // during a time-out turnStartedAt lies in the future, so nothing is deducted
  const { turnStartedAt } = room;
  const left = (ms: number) => timeLeft(ms, turnStartedAt, now);
  return turnOf(room) === BLACK ? [left(black), white] : [black, left(white)];
}

/** The room with its game over, and nothing left to answer or to wait for. */
const finished = (room: Room, winner: Player | 0, reason: Reason): Room => ({
  ...room,
  status: 'finished',
  winner,
  reason,
  turnStartedAt: null,
  undoBy: null,
  pause: null,
});

/** If the side to move has run out of time, return the finished room and when it happened; otherwise null. */
export function timeout(room: Room, now: number): { room: Room; at: number } | null {
  if (room.status !== 'playing' || room.minutes === 0 || room.turnStartedAt === null) return null;
  const side = turnOf(room);
  const at = room.turnStartedAt + room.clock[side === BLACK ? 0 : 1];
  if (now < at) return null;
  return { room: finished({ ...room, clock: remaining(room, at) }, other(side), 'time'), at };
}

/** Place a stone: checks the turn and the point, stops the mover's clock, and ends the game on five or a full board. */
export function move(room: Room, act: ColorAct, cell: unknown): Result {
  if (room.status !== 'playing') return NOT_PLAYING;
  const { seat, now } = act;
  const pausing = pauseState(room, now);
  if (pausing === 'on') return PAUSED;
  if (turnOf(room) !== seat) return conflict('not your turn');
  if (isStale(act, room, 'turn')) return STALE;
  const board = boardFromMoves(room.moves);
  if (!isValidMove(board, cell)) return invalid('invalid move');
  board[cell] = seat;
  const moved = { ...room, moves: [...room.moves, cell], clock: remaining(room, now) };
  const line = winningLine(board, cell);
  // a time-out request that is still waiting stays, whatever the move did
  const stillAsked = pausing === 'asked' ? room.pause : null;
  if (line) return done({ ...finished(moved, seat, 'five'), winLine: line, pause: stillAsked });
  if (isFull(board)) return done({ ...finished(moved, 0, 'draw'), pause: stillAsked });
  // moving on declines a pending undo
  return done({ ...moved, since: changed(room, 'turn'), turnStartedAt: now, undoBy: null, pause: stillAsked });
}

/** Give up the game. Either player may resign at any moment, on their turn or not. */
export function resign(room: Room, act: ColorAct): Result {
  if (room.status !== 'playing') return NOT_PLAYING;
  if (isStale(act, room, 'game')) return STALE;
  const { seat, now } = act;
  return done(finished({ ...room, clock: remaining(room, now) }, other(seat), 'resign'));
}

const REQUEST_ACTIONS = ['request', 'accept', 'decline', 'cancel'] as const;
/** What a player can do with a request: make it, answer it, or take it back. */
export type RequestAction = (typeof REQUEST_ACTIONS)[number];

/** Undo and pause share the same request and response actions. */
export const isRequestAction = (value: unknown): value is RequestAction =>
  REQUEST_ACTIONS.some((action) => action === value);

/** Only who asked may cancel a request, and only the opponent may answer it. */
function notTheirs(askedBy: Player, seat: Player, action: RequestAction): Failure | null {
  if (action === 'cancel') return askedBy === seat ? null : conflict('not your request');
  return askedBy === seat ? conflict('your opponent has to answer') : null;
}

/** Asks for the last move back, which only the player who made it may do. */
function requestUndo(room: Room, act: ColorAct): Result {
  if (room.moves.length === 0 || turnOf(room) === act.seat) {
    return conflict('you can only take back the move you just played');
  }
  if (room.undoBy !== null) return conflict('an undo request is already pending');
  if (isStale(act, room, 'turn')) return STALE;
  return done({ ...room, since: changed(room, 'undo'), undoBy: act.seat });
}

/**
 * Take-back: the player who just moved may ask; the opponent accepts or
 * declines. Accepting rewinds one move. No time is given back.
 */
export function undo(room: Room, act: ColorAct, action: RequestAction): Result {
  if (room.status !== 'playing') return NOT_PLAYING;
  const { seat, now } = act;
  if (pauseState(room, now) === 'on') return PAUSED;
  if (action === 'request') return requestUndo(room, act);
  if (room.undoBy === null) return conflict('no undo request is pending');
  const refused = notTheirs(room.undoBy, seat, action);
  if (refused) return refused;
  if (isStale(act, room, 'undo')) return STALE;
  const answered = { ...room, undoBy: null };
  if (action !== 'accept') return done(answered);
  return done({
    ...answered,
    since: changed(room, 'turn'),
    moves: room.moves.slice(0, -1),
    clock: remaining(room, now),
    turnStartedAt: now,
  });
}

/**
 * Time-out. A player asks for 5–60 seconds; the opponent has PAUSE_ANSWER_MS
 * to answer and play simply goes on meanwhile. If they agree, both clocks stop
 * for that long. No answer in time, or a refusal, changes nothing.
 */
export function pause(
  room: Room,
  act: ColorAct,
  { action, seconds }: { action: RequestAction; seconds?: unknown },
): Result {
  if (room.status !== 'playing') return NOT_PLAYING;
  const { seat, now } = act;
  const state = pauseState(room, now);
  if (action === 'request') {
    if (state !== 'none') return conflict('a time-out is already asked for or running');
    if (!isWholeBetween(seconds, PAUSE_SECONDS.min, PAUSE_SECONDS.max)) return invalid('bad time-out length');
    if (isStale(act, room, 'game')) return STALE;
    return done({ ...room, since: changed(room, 'pause'), pause: { by: seat, seconds, askedAt: now, until: null } });
  }
  if (state !== 'asked' || !room.pause) return conflict('no time-out request is waiting');
  const refused = notTheirs(room.pause.by, seat, action);
  if (refused) return refused;
  if (isStale(act, room, 'pause')) return STALE;
  if (action !== 'accept') return done({ ...room, pause: null });
  // Bank the time used so far, then start the turn again when the time-out ends.
  const until = now + room.pause.seconds * SECOND_MS;
  return done({ ...room, clock: remaining(room, now), turnStartedAt: until, pause: { ...room.pause, until } });
}

/** Both players have to ask. The second request starts a new game with the colors swapped. */
export function rematch(room: Room, act: ColorAct): Result {
  if (room.status !== 'finished') return conflict('game is still in progress');
  if (isStale(act, room, 'game')) return STALE;
  const { seat, now } = act;
  if (room.rematchBy === null || room.rematchBy === seat) return done({ ...room, rematchBy: seat });
  const { tokens, seen } = room;
  return done({
    ...room,
    ...freshGame(room.minutes),
    tokens: { [BLACK]: tokens[WHITE], [WHITE]: tokens[BLACK] },
    seen: { [BLACK]: seen[WHITE], [WHITE]: seen[BLACK] },
    since: changed(room, 'game', 'turn'),
    status: 'playing',
    startedAt: now,
    turnStartedAt: now,
    game: room.game + 1,
  });
}

/** The time-out as a client sees it, or null if there is none right now. */
function pauseView(room: Room, now: number): PauseView | null {
  const state = pauseState(room, now);
  if (state === 'none' || !room.pause) return null;
  const { by, seconds, askedAt, until } = room.pause;
  return { by, seconds, state, msLeft: (until ?? askedAt + PAUSE_ANSWER_MS) - now };
}

/** Spectators of either kind of room who polled recently. */
export const spectatorCount = ({ watchers = {} }: Pick<Room, 'watchers'>, now: number): number =>
  Object.values(watchers).filter((at) => now - at < ONLINE_WINDOW_MS).length;

/** What a client may see: everything except the tokens. */
export function view(room: Room, you: Player | null, now: number): RoomView {
  const { code, status, moves, winner, reason, winLine, minutes, undoBy, rematchBy, game, version } = room;
  const isOnline = (color: Player) => isTaken(room, color) && now - room.seen[color] < ONLINE_WINDOW_MS;
  return {
    code,
    status,
    moves,
    winner,
    reason,
    winLine,
    minutes,
    undoBy,
    rematchBy,
    game,
    version,
    you,
    turn: turnOf(room),
    joined: [isTaken(room, BLACK), isTaken(room, WHITE)],
    ready: room.ready ?? [],
    clock: remaining(room, now),
    online: [isOnline(BLACK), isOnline(WHITE)],
    pause: pauseView(room, now),
    spectators: spectatorCount(room, now),
  };
}
