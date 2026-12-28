// The events and game summaries of 3–8 player rooms; what both kinds of room have in common is in log.ts.
import type { AdviceInfo } from '@gomoku/shared/room';
import { baseEvent, gameSummary, moveDetails } from './log.ts';
import type { Cause, EventType, Finish, LogEvent } from './log.ts';
import type { MultiRoom } from './multigame.ts';
import type { Act, Change } from './roomResult.ts';

/** An event with the fields every 3–8 player event has. */
export const multiEvent = (room: MultiRoom, type: EventType, cause: Cause): LogEvent => ({
  ...baseEvent(room, type, cause),
  mode: 'multi',
  players: room.players,
  ply: room.moves.length,
});

/** A confirmation only produces a start event if it was the last one needed. */
export function multiReadyEvents({ before, after }: Change<MultiRoom>, act: Act): LogEvent[] {
  if (after.status !== 'playing') return [];
  if (before.status === 'finished') return [multiEvent(after, 'new_game', act)];
  return [multiEvent(after, 'start', { seat: null, now: act.now })];
}

/** A stone was placed. */
export const multiMoveEvent = (change: Change<MultiRoom>, act: Act, advice: AdviceInfo): LogEvent => ({
  ...multiEvent(change.after, 'move', act),
  ...moveDetails(change, advice, act.now),
});

/** When a game has just ended: the 'finish' event and the game summary. */
export function multiFinishRecords(change: Change<MultiRoom>, now: number): Finish | null {
  const game = gameSummary(change, now);
  if (!game) return null;
  const { winner, reason } = game;
  const { players, by } = change.after;
  return {
    event: { ...multiEvent(change.after, 'finish', { seat: null, now }), winner, reason },
    game: { ...game, mode: 'multi', players, by },
  };
}
