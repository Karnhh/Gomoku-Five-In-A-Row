import { cellLabel } from '@gomoku/shared/rules';
import type { AdviceInfo } from '@gomoku/shared/room';
import type { EventType, GameRecord, LogEvent } from './log.ts';
import type { MultiRoom } from './multigame.ts';
import type { RoomStore } from './store.ts';

/** An event with the fields every 3–8 player event has. */
export const multiEvent = (room: MultiRoom, type: EventType, seat: number | null, now: number): LogEvent => ({
  type,
  code: room.code,
  roomId: room.roomId,
  game: room.game,
  at: new Date(now),
  color: seat,
  mode: 'multi',
  players: room.players,
  ply: room.moves.length,
});

/** A confirmation only produces a start event if it was the last one needed. */
export function multiReadyEvents(before: MultiRoom, after: MultiRoom, seat: number, now: number): LogEvent[] {
  if (after.status !== 'playing') return [];
  return [
    before.status === 'finished' ? multiEvent(after, 'new_game', seat, now) : multiEvent(after, 'start', null, now),
  ];
}

/** A stone was placed, with the time taken and what the advisor was showing. */
export function multiMoveEvent(
  before: MultiRoom,
  after: MultiRoom,
  seat: number,
  cell: number,
  advice: AdviceInfo,
  now: number,
): LogEvent {
  return {
    ...multiEvent(after, 'move', seat, now),
    cell,
    label: cellLabel(cell),
    thinkMs: before.turnStartedAt === null ? 0 : now - before.turnStartedAt,
    advice,
    adviceBest: advice.best === null ? null : cellLabel(advice.best),
    clock: after.clock,
  };
}

/** When a game has just ended: the 'finish' event and the game summary. */
function finish(before: MultiRoom, after: MultiRoom, now: number): { event: LogEvent; game: GameRecord } | null {
  if (before.status === 'finished' || after.status !== 'finished' || after.winner === null || after.reason === null)
    return null;
  const started = after.startedAt;
  return {
    event: { ...multiEvent(after, 'finish', null, now), winner: after.winner, reason: after.reason },
    game: {
      code: after.code,
      roomId: after.roomId,
      game: after.game,
      minutes: after.minutes ?? 0,
      mode: 'multi',
      players: after.players,
      moves: after.moves,
      by: after.by,
      labels: after.moves.map(cellLabel),
      plies: after.moves.length,
      winner: after.winner,
      reason: after.reason,
      startedAt: started === null ? null : new Date(started),
      endedAt: new Date(now),
      durationMs: started === null ? null : now - started,
    },
  };
}

/** Write to the log, adding the finish records if the change ended the game. Logging never breaks a game. */
export async function recordMultiChange(
  store: RoomStore,
  before: MultiRoom | null,
  after: MultiRoom,
  events: LogEvent[],
  now: number,
): Promise<void> {
  try {
    const fin = before ? finish(before, after, now) : null;
    for (const e of fin ? [...events, fin.event] : events) await store.log(e);
    if (fin) await store.saveGame(fin.game);
  } catch {
    console.error('log write failed');
  }
}
