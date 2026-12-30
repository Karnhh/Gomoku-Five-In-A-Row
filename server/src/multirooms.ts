// 3–8 player rooms (/api/multi): their rules (multigame.ts) and events (multiLog.ts) as the routes need them.
import { isClockMinutes } from '@gomoku/shared/room';
import { isPlayerCount } from '@gomoku/shared/multi';
import { isCell } from '@gomoku/shared/rules';
import { sanitizeAdvice } from './log.ts';
import {
  createMultiRoom,
  expireMultiClock,
  joinMulti,
  leaveMulti,
  moveMulti,
  multiView,
  newGameMulti,
  seatOf,
  seenNow,
  setMultiReady,
  skipOffline,
  startMulti,
} from './multigame.ts';
import type { MultiRoom } from './multigame.ts';
import { multiEvent, multiFinishRecords, multiMoveEvent, multiReadyEvents } from './multiLog.ts';
import { invalid } from './roomResult.ts';
import { readiness } from './roomRoutes.ts';
import type { ReadAction, RoomMode } from './roomRoutes.ts';

/** What a player can do, by the last part of the address. */
const ACTIONS: Record<string, ReadAction<MultiRoom, number>> = {
  ready: readiness(setMultiReady, multiReadyEvents),
  start: () => ({
    apply: startMulti,
    events: ({ after }, act) => [multiEvent(after, 'start', act)],
  }),
  move({ cell, advice }) {
    if (!isCell(cell)) return invalid('invalid move');
    return {
      apply: (room, act) => moveMulti(room, act, cell),
      events: (change, act) => [multiMoveEvent(change, act, sanitizeAdvice(advice))],
    };
  },
  leave: () => ({
    apply: leaveMulti,
    events: ({ after }, act) => [multiEvent(after, 'leave', act)],
  }),
  'new-game': () => ({ apply: newGameMulti, events: multiReadyEvents }),
};

/** Rooms for three to eight players, as the routes serve them. */
export const MULTI_ROOMS: RoomMode<MultiRoom, number> = {
  kind: 'multi',
  seatName: 'seat',
  load: (store, code) => store.getMulti(code),
  seatOf,
  view: multiView,
  plan({ players, minutes = 0 }) {
    if (!isClockMinutes(minutes)) return invalid('invalid clock duration');
    if (!isPlayerCount(players)) return invalid('players must be a whole number from 3 to 8');
    return {
      room: (code, hostToken, now) => createMultiRoom({ code, hostToken, players, minutes }, now),
      event: (room, act) => ({ ...multiEvent(room, 'create', act), minutes }),
    };
  },
  join: joinMulti,
  joinEvent: (room, act) => multiEvent(room, 'join', act),
  // Acting counts as being online, so the player is never skipped for it.
  noteSeen: seenNow,
  /** The clock of the player to move, or their turn if they are away and there is no clock. */
  overdue(room, now) {
    const cause = { seat: room.turn, now };
    const expired = expireMultiClock(room, now);
    if (expired) return { room: expired, events: [{ ...multiEvent(expired, 'timeout', cause), clock: expired.clock }] };
    const skipped = skipOffline(room, now);
    return skipped && { room: skipped, events: [multiEvent(skipped, 'skip', cause)] };
  },
  finish: multiFinishRecords,
  actions: ACTIONS,
};
