// The store of the tests and of local development: everything in the memory of the process.
import type { Room } from './game.ts';
import type { GameRecord, LogEvent } from './log.ts';
import type { MultiRoom } from './multigame.ts';
import { MAX_WATCHERS } from './presence.ts';
import { canAllocate } from './roomCodes.ts';
import type { Act } from './roomResult.ts';
import { asMulti, asTwo, gameUpdate, kindOf } from './store.ts';
import type { LiveRoom, RoomStore, Watch } from './store.ts';

/** Everything in process memory: for tests and local development. Lost on restart. */
export class MemoryStore implements RoomStore {
  private readonly rooms = new Map<string, LiveRoom>();
  /** the event log, kept so tests (and local development) can inspect it */
  readonly events: LogEvent[] = [];
  /** the game summaries, likewise */
  readonly games: GameRecord[] = [];

  async insert(room: LiveRoom): Promise<boolean> {
    if (!canAllocate(room.code, kindOf(room)) || this.rooms.has(room.code)) return false;
    this.rooms.set(room.code, structuredClone(room));
    return true;
  }

  async get(code: string): Promise<Room | null> {
    return structuredClone(asTwo(this.rooms.get(code)));
  }

  async getMulti(code: string): Promise<MultiRoom | null> {
    return structuredClone(asMulti(this.rooms.get(code)));
  }

  /** The stored room, if it is still the one the caller has seen. */
  private current(room: LiveRoom): LiveRoom | null {
    const stored = this.rooms.get(room.code);
    return stored && stored.roomId === room.roomId && kindOf(stored) === kindOf(room) ? stored : null;
  }

  async replace(room: LiveRoom): Promise<boolean> {
    const stored = this.current(room);
    if (!stored || stored.version !== room.version || stored.pollVersion !== room.pollVersion) return false;
    Object.assign(stored, structuredClone(gameUpdate(room)));
    return true;
  }

  async touch(room: LiveRoom, { seat, now }: Act): Promise<boolean> {
    const stored = this.current(room);
    if (!stored || stored.game !== room.game) return false;
    const seen: Record<number, number> = stored.seen;
    if (seen[seat] >= now) return false;
    seen[seat] = now;
    stored.pollVersion = (stored.pollVersion ?? 0) + 1;
    return true;
  }

  async watch(room: LiveRoom, { key, now, drop }: Watch): Promise<boolean> {
    const stored = this.current(room);
    if (!stored) return false;
    const watchers = stored.watchers ?? {};
    if (drop.some((gone) => watchers[gone] !== room.watchers?.[gone])) return false;
    if (!(key in watchers) && Object.keys(watchers).length - drop.length >= MAX_WATCHERS) return false;
    watchers[key] = Math.max(watchers[key] ?? 0, now);
    for (const gone of drop) delete watchers[gone];
    stored.watchers = watchers;
    return true;
  }

  async log(event: LogEvent): Promise<void> {
    this.events.push(structuredClone(event));
  }

  async saveGame(game: GameRecord): Promise<void> {
    const { roomId, code, game: number } = game;
    const saved = this.games.findIndex((old) => old.roomId === roomId && old.code === code && old.game === number);
    if (saved >= 0) this.games[saved] = structuredClone(game);
    else this.games.push(structuredClone(game));
  }
}
