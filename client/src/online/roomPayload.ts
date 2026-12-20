import { MAX_PLAYERS, validPlayerCount } from '@gomoku/shared/multi';
import { isRoomCode } from '@gomoku/shared/room';
import { CELLS } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import type { CreateRoomReply, JoinRoomReply, PauseView, RoomView, Status } from '@gomoku/shared/room';
import type { CreateMultiReply, JoinMultiReply, MultiRoomView } from '@gomoku/shared/multiroom';

export type Guard<T> = (value: unknown) => value is T;
type Fields<T> = { [K in keyof T]-?: Guard<T[K]> };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function passes<T extends object>(fields: Fields<T>): Guard<T> {
  return (value): value is T =>
    isRecord(value) && Object.entries<Guard<unknown>>(fields).every(([key, check]) => check(value[key]));
}

const isCode = (value: unknown): value is string => typeof value === 'string' && isRoomCode(value);
const isToken = (value: unknown): value is string => typeof value === 'string' && value.length > 0;
const isFlag = (value: unknown): value is boolean => typeof value === 'boolean';
const isColor = (value: unknown): value is Player => value === 1 || value === 2;
const isClockMs = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function wholeBetween(min: number, max: number): Guard<number> {
  return (value): value is number =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}

function oneOf<const T extends readonly (string | number | boolean)[]>(...values: T): Guard<T[number]> {
  return (value): value is T[number] => values.some((option) => value === option);
}

function nullable<T>(check: Guard<T>): Guard<T | null> {
  return (value): value is T | null => value === null || check(value);
}

function listOf<T>(check: Guard<T>): Guard<T[]> {
  return (value): value is T[] => Array.isArray(value) && value.every((item: unknown) => check(item));
}

function pairOf<T>(check: Guard<T>): Guard<[T, T]> {
  return (value): value is [T, T] => Array.isArray(value) && value.length === 2 && check(value[0]) && check(value[1]);
}

const isSeat = wholeBetween(1, MAX_PLAYERS);
const isCell = wholeBetween(0, CELLS - 1);
const isCount = wholeBetween(0, Number.MAX_SAFE_INTEGER);
const isGameNumber = wholeBetween(1, Number.MAX_SAFE_INTEGER);
const isStatus: Guard<Status> = oneOf('waiting', 'playing', 'finished');
const isPause = passes<PauseView>({
  by: isColor,
  state: oneOf('asked', 'on'),
  seconds: isCount,
  msLeft: isClockMs,
});

const gameFields = {
  code: isCode,
  status: isStatus,
  moves: listOf(isCell),
  winLine: nullable(listOf(isCell)),
  spectators: isCount,
  version: isCount,
  game: isGameNumber,
};

export const isRoomView = passes<RoomView>({
  ...gameFields,
  you: nullable(isColor),
  turn: isColor,
  winner: nullable(oneOf(0, 1, 2)),
  reason: nullable(oneOf('five', 'time', 'resign', 'draw')),
  minutes: isCount,
  clock: pairOf(isClockMs),
  undoBy: nullable(isColor),
  rematchBy: nullable(isColor),
  joined: pairOf(isFlag),
  ready: listOf(isColor),
  online: pairOf(isFlag),
  pause: nullable(isPause),
});

const isMultiViewShape = passes<MultiRoomView>({
  ...gameFields,
  players: (value): value is number => typeof value === 'number' && validPlayerCount(value),
  you: nullable(isSeat),
  host: isSeat,
  by: listOf(isSeat),
  turn: wholeBetween(0, MAX_PLAYERS),
  out: listOf(isSeat),
  winner: nullable(wholeBetween(0, MAX_PLAYERS)),
  reason: nullable(oneOf('five', 'time', 'last', 'draw')),
  first: isSeat,
  hostAway: isFlag,
  joined: listOf(isFlag),
  ready: listOf(isSeat),
  online: listOf(isFlag),
  skipped: isCount,
  clock: (value): value is MultiRoomView['clock'] => value === undefined || value === null || listOf(isClockMs)(value),
});

export function isMultiRoomView(value: unknown): value is MultiRoomView {
  if (!isMultiViewShape(value)) return false;
  const { players, moves, by, out, winner, turn, first, host, you, ready, online, joined, clock } = value;
  const seats = [turn, first, host, you ?? 0, winner ?? 0, ...by, ...ready, ...out];
  return (
    by.length === moves.length &&
    seats.every((seat) => seat <= players) &&
    online.length === players + 1 &&
    joined.length === players + 1 &&
    (!clock || clock.length === players + 1)
  );
}

export const isCreateRoomReply = passes<CreateRoomReply>({ code: isCode, token: isToken, color: isColor });
export const isCreateMultiReply = passes<CreateMultiReply>({ code: isCode, token: isToken, seat: isSeat });

const isSpectator = passes<{ spectator: true }>({ spectator: oneOf(true) });
const isTwoPlayerSeat = passes<{ token: string; color: Player }>({ token: isToken, color: isColor });
const isMultiSeat = passes<{ token: string; seat: number }>({ token: isToken, seat: isSeat });
export const isJoinRoomReply: Guard<JoinRoomReply> = (value): value is JoinRoomReply =>
  isTwoPlayerSeat(value) || isSpectator(value);
export const isJoinMultiReply: Guard<JoinMultiReply> = (value): value is JoinMultiReply =>
  isMultiSeat(value) || isSpectator(value);
