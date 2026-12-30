// Two-player rooms (/api/rooms): their rules (game.ts) and events (log.ts) as the routes need them.
import { isClockMinutes, isFirst } from '@gomoku/shared/room';
import type { Player } from '@gomoku/shared/rules';
import {
  colorOf,
  createRoom,
  isRequestAction,
  join,
  move,
  pause,
  rematch,
  resign,
  setReady,
  timeout,
  undo,
  view,
} from './game.ts';
import type { Room } from './game.ts';
import { createEvent, finishRecords, joinEvent, moveEvent, sanitizeAdvice, simpleEvent, timeoutEvent } from './log.ts';
import type { LogEvent } from './log.ts';
import { invalid } from './roomResult.ts';
import type { Act, Change } from './roomResult.ts';
import { readiness } from './roomRoutes.ts';
import type { ReadAction, RoomMode } from './roomRoutes.ts';

type RoomChange = Change<Room>;
type ColorAct = Act<Player>;

/** What a room gets if the request does not say, or says nonsense. */
const DEFAULT_MINUTES = 5;

const BAD_ACTION = invalid('bad action');

/** The first of the two requests is an event of its own, the second starts the next game; asking twice is nothing. */
function rematchEvents({ before, after }: RoomChange, act: ColorAct): LogEvent[] {
  if (after.status === 'playing') return [simpleEvent(after, 'rematch_start', act)];
  return before.rematchBy === after.rematchBy ? [] : [simpleEvent(after, 'rematch_request', act)];
}

/** What a player can do, by the last part of the address. */
const ACTIONS: Record<string, ReadAction<Room, Player>> = {
  ready: readiness(setReady, ({ after }, act) =>
    after.status === 'playing' ? [simpleEvent(after, 'start', act)] : [],
  ),
  move: ({ cell, advice }) => ({
    apply: (room, act) => move(room, act, cell),
    events: (change, act) => [moveEvent(change, act, sanitizeAdvice(advice))],
  }),
  resign: () => ({
    apply: resign,
    events: ({ after }, act) => [simpleEvent(after, 'resign', act)],
  }),
  undo({ action }) {
    if (!isRequestAction(action)) return BAD_ACTION;
    return {
      apply: (room, act) => undo(room, act, action),
      events: ({ before }, act) => [simpleEvent(before, `undo_${action}`, act)],
    };
  },
  pause({ action, seconds }) {
    if (!isRequestAction(action)) return BAD_ACTION;
    return {
      apply: (room, act) => pause(room, act, { action, seconds }),
      events: ({ before, after }, act) => [
        { ...simpleEvent(after, `pause_${action}`, act), seconds: (after.pause ?? before.pause)?.seconds },
      ],
    };
  },
  rematch: () => ({ apply: rematch, events: rematchEvents }),
};

/** Rooms for two players, as the routes serve them. */
export const TWO_PLAYER_ROOMS: RoomMode<Room, Player> = {
  kind: 'two',
  seatName: 'color',
  load: (store, code) => store.get(code),
  seatOf: colorOf,
  view,
  plan({ first: wish, minutes: time }) {
    const first = isFirst(wish) ? wish : 'random';
    const minutes = isClockMinutes(time) ? time : DEFAULT_MINUTES;
    return {
      room: (code, hostToken, now) => createRoom({ code, hostToken, first, minutes }, now),
      event: (room, act) => createEvent(room, first, act),
    };
  },
  join,
  joinEvent,
  // Nobody's turn is skipped for being away, so there is nothing to note.
  noteSeen: (room) => room,
  overdue(room, now) {
    const over = timeout(room, now);
    return over && { room: over, events: [timeoutEvent(room, now)] };
  },
  finish: finishRecords,
  actions: ACTIONS,
};
