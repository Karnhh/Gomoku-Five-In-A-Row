// What the server's answers about rooms must look like before the page believes them.
import { MAX_PLAYERS, isPlayerCount } from '@gomoku/shared/multi';
import type { CreateMultiReply, JoinMultiReply, MultiRoomView } from '@gomoku/shared/multiroom';
import { isRoomCode } from '@gomoku/shared/room';
import type { CreateRoomReply, JoinRoomReply, PauseView, RoomView, Status } from '@gomoku/shared/room';
import { BLACK, WHITE, isCell } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { isFiniteNumber, isFlag, isText, listOf, nullable, oneOf, pairOf, passes, wholeBetween } from '../guards.ts';
import type { Guard } from '../guards.ts';

// The parts that the answers are made of.
const isCode = (value: unknown): value is string => isText(value) && isRoomCode(value);
const isToken = (value: unknown): value is string => isText(value) && value.length > 0;
const isColor: Guard<Player> = oneOf(BLACK, WHITE);
const isClockMs = (value: unknown): value is number => isFiniteNumber(value) && value >= 0;
const isSeat = wholeBetween(1, MAX_PLAYERS);
const isCount = wholeBetween(0, Number.MAX_SAFE_INTEGER);
const isGameNumber = wholeBetween(1, Number.MAX_SAFE_INTEGER);
const isStatus: Guard<Status> = oneOf('waiting', 'playing', 'finished');
const isPause = passes<PauseView>({
  by: isColor,
  state: oneOf('asked', 'on'),
  seconds: isCount,
  msLeft: isClockMs,
});

/** What the answers about both kinds of room have in common. */
const gameFields = {
  code: isCode,
  status: isStatus,
  moves: listOf(isCell),
  winLine: nullable(listOf(isCell)),
  spectators: isCount,
  version: isCount,
  game: isGameNumber,
};

/** Is this a room for two? */
export const isRoomView = passes<RoomView>({
  ...gameFields,
  you: nullable(isColor),
  turn: isColor,
  winner: nullable(oneOf(0, BLACK, WHITE)),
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
  players: isPlayerCount,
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
  // missing from servers that knew no clock for more than two
  clock: (value): value is MultiRoomView['clock'] => value === undefined || nullable(listOf(isClockMs))(value),
});

/** Is this a room for three to eight, with no seat beyond the last one and a place for everyone in every list? */
export function isMultiRoomView(value: unknown): value is MultiRoomView {
  if (!isMultiViewShape(value)) return false;
  const { players, moves, by, out, winner, turn, first, host, you, ready, online, joined, clock } = value;
  const seats = [turn, first, host, you ?? 0, winner ?? 0, ...by, ...ready, ...out];
  // seat 0 stands for nobody
  const bySeat = [online, joined, clock ?? online];
  return (
    by.length === moves.length &&
    seats.every((seat) => seat <= players) &&
    bySeat.every((list) => list.length === players + 1)
  );
}

/** Is this the answer to creating a room? */
export const isCreateRoomReply = passes<CreateRoomReply>({ code: isCode, token: isToken, color: isColor });
/** The same for three to eight players. */
export const isCreateMultiReply = passes<CreateMultiReply>({ code: isCode, token: isToken, seat: isSeat });

const isSpectator = passes<{ spectator: true }>({ spectator: oneOf(true) });
const isTwoPlayerSeat = passes<{ token: string; color: Player }>({ token: isToken, color: isColor });
const isMultiSeat = passes<{ token: string; seat: number }>({ token: isToken, seat: isSeat });
/** Is this the answer to joining a room? */
export const isJoinRoomReply: Guard<JoinRoomReply> = (value): value is JoinRoomReply =>
  isTwoPlayerSeat(value) || isSpectator(value);
/** The same for three to eight players. */
export const isJoinMultiReply: Guard<JoinMultiReply> = (value): value is JoinMultiReply =>
  isMultiSeat(value) || isSpectator(value);
