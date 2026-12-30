// How often an open room asks the server for news. Whoever plays, waits or looks gets it once a second.
// A page that nobody looks at asks three times less, which leaves more of the server to the others.
import type { Status } from '@gomoku/shared/room';

/** How often a room looks whether it is time to ask. */
export const TICK_MS = 1000;
/** Twice within the six seconds after which the server calls a player offline. */
export const SLOW_MS = 3000;
/** A finished game that nobody touches for this long is taken for a forgotten page. */
export const IDLE_MS = 60_000;

/** What both kinds of room say about themselves. */
export interface PacedRoom {
  version: number;
  status: Status;
  /** who confirmed the next game */
  ready: number[];
  /** two-player rooms: who asked for another game */
  rematchBy?: number | null;
}

/** All times are readings of one steady clock, in ms. */
export class PollPace {
  private askedAt = -Infinity;
  private stirredAt: number;
  private version = -1;
  private over = false;

  constructor(now: number) {
    this.stirredAt = now;
  }

  /** The page asks now. */
  asked(now: number): void {
    this.askedAt = now;
  }

  /** Somebody touched the page or came back to it. */
  stirred(now: number): void {
    this.stirredAt = now;
  }

  /** The server's answer. Whatever changed in the room is worth a closer look for a while. */
  saw(room: PacedRoom, now: number): void {
    if (room.version <= this.version) return;
    this.version = room.version;
    // Once somebody wants another game it may start at any moment, and with it a clock.
    this.over = room.status === 'finished' && room.ready.length === 0 && (room.rematchBy ?? null) === null;
    this.stirred(now);
  }

  slow(hidden: boolean, now: number): boolean {
    return hidden || (this.over && now - this.stirredAt >= IDLE_MS);
  }

  /**
   * Is it time to ask? Measured in time and not in ticks, because browsers let the timers of a hidden
   * page tick as rarely as once a minute; half a tick early, because no timer is exact.
   */
  due(hidden: boolean, now: number): boolean {
    return !this.slow(hidden, now) || now - this.askedAt >= SLOW_MS - TICK_MS / 2;
  }
}
