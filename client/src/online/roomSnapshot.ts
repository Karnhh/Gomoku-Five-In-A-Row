import type { RoomView } from '@gomoku/shared/room';
import type { MultiRoomView } from '@gomoku/shared/multiroom';

export type RoomSnapshot<T> = T & { receivedAt: number };

/** Keep position inputs stable when a poll only updates clocks or presence. */
function retainList(previous: number[] | undefined, latest: number[]): number[] {
  return previous?.length === latest.length && previous.every((item, i) => item === latest[i]) ? previous : latest;
}

export function acceptTwoPlayerRoom(
  previous: RoomSnapshot<RoomView> | null,
  latest: RoomView,
  receivedAt: number,
): RoomSnapshot<RoomView> {
  if (previous && previous.version > latest.version) return previous;
  return { ...latest, receivedAt, moves: retainList(previous?.moves, latest.moves) };
}

export function acceptMultiplayerRoom(
  previous: RoomSnapshot<MultiRoomView> | null,
  latest: MultiRoomView,
  receivedAt: number,
): RoomSnapshot<MultiRoomView> {
  if (previous && previous.version > latest.version) return previous;
  return {
    ...latest,
    receivedAt,
    moves: retainList(previous?.moves, latest.moves),
    by: retainList(previous?.by, latest.by),
    out: retainList(previous?.out, latest.out),
  };
}

/** Interpolate between server polls. A running pause only spends time after it ends. */
export function onlineTwoPlayerClock(room: RoomSnapshot<RoomView>, now: number): [number, number] {
  const clock: [number, number] = [...room.clock];
  if (room.status !== 'playing' || room.minutes <= 0) return clock;
  const pausedMs = room.pause?.state === 'on' ? room.pause.msLeft : 0;
  const spent = Math.max(0, now - room.receivedAt - pausedMs);
  const side = room.turn - 1;
  clock[side] = Math.max(0, clock[side] - spent);
  return clock;
}
