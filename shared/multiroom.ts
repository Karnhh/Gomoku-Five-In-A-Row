// Types of the 3–8 player room API (/api/multi), shared by the server and the client.
// Seats are numbered 1..players in turn order; arrays indexed by seat keep index 0 unused.
import type { Status } from './room.ts';

/** last and time identify why the final opponent stopped playing. */
export type MultiReason = 'five' | 'draw' | 'last' | 'time';

export const MULTI_CLOCK_MINUTES = [0, 3, 5, 10] as const;

/** What a client may see of a 3–8 player room: everything except the players' tokens. */
export interface MultiRoomView {
  code: string;
  status: Status;
  /** number of seats, 3–8 */
  players: number;
  /** your seat, or null for a spectator */
  you: number | null;
  /** seat 1 created the room and may start it before every seat is taken */
  host: number;
  /** cells in the order played */
  moves: number[];
  /** the seat that placed each stone in `moves` (skipped turns make this differ from i mod n) */
  by: number[];
  /** seat to move; 0 while waiting */
  turn: number;
  /** Seats that withdrew or ran out of time. Their stones stay on the board. */
  out: number[];
  /** 0 = draw */
  winner: number | null;
  reason: MultiReason | null;
  winLine: number[] | null;
  /** seat that moved first in this game (it moves round one seat each new game) */
  first: number;
  /** while waiting: seat 1 has been away long enough that anyone seated may start the game */
  hostAway: boolean;
  /** joined[s]: seat s is taken (index 0 unused) */
  joined: boolean[];
  /** Seats that confirmed the upcoming game, including a new round after a finish. */
  ready: number[];
  /** online[s]: seat s polled in the last few seconds (index 0 unused) */
  online: boolean[];
  /** how many turns were passed in this game because the player to move was offline */
  skipped: number;
  /** how many spectators are watching right now */
  spectators: number;
  /** number of the current game in this room, from 1 */
  game: number;
  /** Remaining ms as sampled by the server, indexed by seat. Null for untimed rooms. */
  clock?: number[] | null;
  /** goes up with every change, so the client can ignore replies older than what it has */
  version: number;
}

/** Reply to creating a room: its code, and the creator's secret token and seat (always 1). */
export interface CreateMultiReply {
  code: string;
  token: string;
  seat: number;
}
/**
 * Reply to joining: a seat (secret token and seat number), or `spectator` once
 * the game has started or the room is full.
 */
export type JoinMultiReply = { token: string; seat: number } | { spectator: true };
