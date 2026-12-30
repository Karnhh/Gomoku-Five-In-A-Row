// What a player sends can arrive late, when the room is no longer the one they saw: an answer would then reach another
// question, and a move another board. So a room remembers since which of its versions things are as they are, and an act
// says which version was on the player's screen.
import { conflict } from './roomResult.ts';
import type { Act } from './roomResult.ts';

/** The version of the room in which each of these first was as it is now. Rooms stored by older servers lack them. */
export interface Since {
  /** the current game */
  game?: number;
  /** the current turn, and with it the stones on the board */
  turn?: number;
  /** the request to take a move back */
  undo?: number;
  /** the request for a time-out */
  pause?: number;
}

/** A room with its history. */
interface Versioned {
  version: number;
  since?: Since;
}

/** The history of a room after some of these have changed. The change is stored as the next version (gameUpdate). */
export function changed({ version, since }: Versioned, ...parts: (keyof Since)[]): Since {
  return { ...since, ...Object.fromEntries(parts.map((part) => [part, version + 1])) };
}

/** Did the player act before this was as it is now? Pages of older versions do not say what they saw. */
export function isStale({ saw }: Pick<Act, 'saw'>, { since }: Pick<Versioned, 'since'>, part: keyof Since): boolean {
  const from = since?.[part];
  return saw !== undefined && from !== undefined && saw < from;
}

/** The answer to an act that came too late. */
export const STALE = conflict('the room has changed in the meantime');
