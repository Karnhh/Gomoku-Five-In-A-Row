// 3–8 player rooms (/api/multi): their rules (multigame.ts) and events (multiLog.ts) as the routes need them.
import { lastOf } from '@gomoku/shared/lists';
import { isClockMinutes } from '@gomoku/shared/room';
import { isPlayerCount } from '@gomoku/shared/multi';
import { isCell } from '@gomoku/shared/rules';
import { sanitizeAdvice } from './log.ts';
import {
  createMultiRoom,
  expireClocks,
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
  /** The clocks that ran out, or the turn of the player to move if they are away and there is no clock. */
  overdue(room, now) {
    const expired = expireClocks(room, now);
    if (expired.length) {
      const { room: after, at } = lastOf(expired)!;
      const eventOf = ({ seat, at: time, room: left }: (typeof expired)[number]) => ({
        ...multiEvent(left, 'timeout', { seat, now: time }),
        clock: left.clock,
      });
      return { room: after, events: expired.map(eventOf), at };
    }
    const skipped = skipOffline(room, now);
    return skipped && { room: skipped, events: [multiEvent(skipped, 'skip', { seat: room.turn, now })], at: now };
  },
  finish: multiFinishRecords,
  actions: ACTIONS,
};
