// What every rule of a room takes and gives: who acts and when, and the new room or the reason why not.
import { HTTP } from './status.ts';

/** Who acts, and at what time. In a two-player room the seat is the color. */
export interface Act<Seat = number> {
  seat: Seat;
  now: number;
  /** the version of the room that the player had on screen; missing if their page does not say (stale.ts) */
  saw?: number;
}

/** A confirmation for one game of the room, or its withdrawal. */
export interface Readiness {
  ready: boolean;
  /** number of the game inside the room */
  game: number;
}

/** A room before and after something happened. */
export interface Change<R> {
  before: R;
  after: R;
}

/** An act that is refused: the HTTP status and the reason, in English. */
export type Failure = { ok: false; status: number; error: string };

/** A successful action returns the new room, or the same room for a no-op. */
export type RoomResult<R> = { ok: true; room: R } | Failure;

/** An act that is allowed, and the room after it. */
export const done = <R>(room: R): RoomResult<R> => ({ ok: true, room });

/** Makes the failures of one HTTP status. */
const refusal =
  (status: number) =>
  (error: string): Failure => ({ ok: false, status, error });

/** The request makes no sense. */
export const invalid = refusal(HTTP.badRequest);
/** Somebody else may do this, but not whoever asked. */
export const forbidden = refusal(HTTP.forbidden);
/** Not possible in the room as it is now. */
export const conflict = refusal(HTTP.conflict);

/** The confirmed seats after one of them confirms or withdraws, in the order of confirming. */
export const confirmedWith = <Seat>(confirmed: readonly Seat[], seat: Seat, ready: boolean): Seat[] =>
  ready ? [...confirmed, seat] : confirmed.filter((other) => other !== seat);
