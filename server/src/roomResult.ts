type Failure = { ok: false; status: number; error: string };

/** A successful action returns the new room, or the same room for a no-op. */
export type RoomResult<R> = { ok: true; room: R } | Failure;

export const fail = (status: number, error: string): Failure => ({ ok: false, status, error });
export const done = <R>(room: R): RoomResult<R> => ({ ok: true, room });
