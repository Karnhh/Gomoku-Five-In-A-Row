// Where rooms live. On Vercel the Express app is a serverless function that
// keeps nothing between requests, so rooms must be in MongoDB (mongoStore.ts).
// An in-memory map (memoryStore.ts) is available only in local development and
// tests. defaultStore.ts chooses.
import type { Room } from './game.ts';
import type { GameRecord, LogEvent } from './log.ts';
import type { MultiRoom } from './multigame.ts';
import type { RoomKind } from './roomCodes.ts';
import type { Act } from './roomResult.ts';

/** A room of either kind, as it is stored. */
export type LiveRoom = Room | MultiRoom;

const isMulti = (room: LiveRoom): room is MultiRoom => 'players' in room;
/** Which kind of room this is. */
export const kindOf = (room: LiveRoom): RoomKind => (isMulti(room) ? 'multi' : 'two');
/** The room if it is one for two players, else null. */
export const asTwo = (room: LiveRoom | null | undefined): Room | null => (room && !isMulti(room) ? room : null);
/** The room if it is one for three to eight players, else null. */
export const asMulti = (room: LiveRoom | null | undefined): MultiRoom | null => (room && isMulti(room) ? room : null);

/** The fields a game write stores. */
export function gameUpdate(room: LiveRoom) {
  // Polls of spectators have no bearing on the game and must survive every move.
  const { watchers: _watchers, ...state } = room;
  return { ...state, version: room.version + 1, updatedAt: new Date() };
}

/** One poll of a spectator, known by the hash of their key, and the spectators to forget. */
export interface Watch {
  key: string;
  now: number;
  drop: readonly string[];
}

/** Storage for rooms and the analysis log. The routes only ever talk to this interface. */
export interface RoomStore {
  /** False if a code belongs to the other mode or is already taken. */
  insert(room: LiveRoom): Promise<boolean>;
  /** The two-player room with this code, or null. */
  get(code: string): Promise<Room | null>;
  /** The 3–8 player room with this code, or null. */
  getMulti(code: string): Promise<MultiRoom | null>;
  /** A newer player poll or game action invalidates a decision made on an older room. */
  replace(room: LiveRoom): Promise<boolean>;
  /** Record a player poll without changing the public game version or extending the TTL. */
  touch(room: LiveRoom, poll: Act): Promise<boolean>;
  /** Record a spectator poll independently of the players. */
  watch(room: LiveRoom, poll: Watch): Promise<boolean>;
  /** Append one event to the log. */
  log(event: LogEvent): Promise<void>;
  /** Store the summary of a finished game (once per room + game number). */
  saveGame(game: GameRecord): Promise<void>;
}
