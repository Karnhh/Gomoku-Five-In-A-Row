// Where rooms live. On Vercel the Express app is a serverless function that
// keeps nothing between requests, so rooms must be in MongoDB. The real site
// reads MONGODB_URI and everything else reads MONGODB_URI_DEV (see mongoVar).
// An in-memory map is available only in local development and tests.

import { MongoClient } from 'mongodb';
import type { Collection } from 'mongodb';
import { MAX_WATCHERS } from './presence.ts';
import { canAllocate } from './roomCodes.ts';
import type { RoomKind } from './roomCodes.ts';
import type { Room } from './game.ts';
import type { MultiRoom } from './multigame.ts';
import { deployEnv } from './log.ts';
import type { GameRecord, LogEvent } from './log.ts';

export type LiveRoom = Room | MultiRoom;

const kindOf = (room: LiveRoom): RoomKind => ('players' in room ? 'multi' : 'two');

/** The fields a game write stores. */
function gameUpdate(room: LiveRoom) {
  // Polls of spectators have no bearing on the game and must survive every move.
  const { watchers: _watchers, ...state } = room;
  return { ...state, version: room.version + 1, updatedAt: new Date() };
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
  touch(room: LiveRoom, seat: number, now: number): Promise<boolean>;
  /** Record a spectator poll independently of the players. */
  watch(room: LiveRoom, key: string, now: number, drop: string[]): Promise<boolean>;
  /** Append one event to the log. */
  log(event: LogEvent): Promise<void>;
  /** Store the summary of a finished game (once per room + game number). */
  saveGame(game: GameRecord): Promise<void>;
}

/** Everything in process memory: for tests and local development. Lost on restart. */
export class MemoryStore implements RoomStore {
  private readonly rooms = new Map<string, LiveRoom>();
  /** the event log, kept so tests (and local development) can inspect it */
  events: LogEvent[] = [];
  /** the game summaries, likewise */
  games: GameRecord[] = [];

  async insert(room: LiveRoom): Promise<boolean> {
    if (!canAllocate(room.code, kindOf(room)) || this.rooms.has(room.code)) return false;
    this.rooms.set(room.code, structuredClone(room));
    return true;
  }

  async get(code: string): Promise<Room | null> {
    const room = this.rooms.get(code);
    return room && !('players' in room) ? structuredClone(room) : null;
  }

  async getMulti(code: string): Promise<MultiRoom | null> {
    const room = this.rooms.get(code);
    return room && 'players' in room ? structuredClone(room) : null;
  }

  private current(room: LiveRoom) {
    const stored = this.rooms.get(room.code);
    return stored && stored.roomId === room.roomId && kindOf(stored) === kindOf(room) ? stored : null;
  }

  async replace(room: LiveRoom): Promise<boolean> {
    const stored = this.current(room);
    if (!stored || stored.version !== room.version || stored.pollVersion !== room.pollVersion) return false;
    Object.assign(stored, structuredClone(gameUpdate(room)));
    return true;
  }

  async touch(room: LiveRoom, seat: number, now: number): Promise<boolean> {
    const stored = this.current(room);
    if (!stored || stored.game !== room.game) return false;
    const seen: Record<number, number> = stored.seen;
    if (seen[seat] >= now) return false;
    seen[seat] = now;
    stored.pollVersion = (stored.pollVersion ?? 0) + 1;
    return true;
  }

  async watch(room: LiveRoom, key: string, now: number, drop: string[]): Promise<boolean> {
    const stored = this.current(room);
    if (!stored) return false;
    const watchers = (stored.watchers ??= {});
    if (drop.some((k) => watchers[k] !== room.watchers?.[k])) return false;
    if (!(key in watchers) && Object.keys(watchers).length - drop.length >= MAX_WATCHERS) return false;
    watchers[key] = Math.max(watchers[key] ?? 0, now);
    for (const k of drop) delete watchers[k];
    return true;
  }

  async log(event: LogEvent): Promise<void> {
    this.events.push(structuredClone(event));
  }

  async saveGame(game: GameRecord): Promise<void> {
    const i = this.games.findIndex((g) => g.roomId === game.roomId && g.code === game.code && g.game === game.game);
    if (i >= 0) this.games[i] = structuredClone(game);
    else this.games.push(structuredClone(game));
  }
}

/** Legacy game summaries retain their original unique index. */
interface Collections {
  rooms: Collection<LiveRoom>;
  multis: Collection<LiveRoom>;
  events: Collection<LogEvent>;
  games: Collection<GameRecord>;
  gamesV2: Collection<GameRecord>;
}

/** Connect, and make sure every index exists; on failure the client is closed again. */
async function open(uri: string, database: string): Promise<Collections> {
  // fail within 10 s rather than the driver's 30 s, well inside a serverless request's time limit
  // (a connection string that sets its own timeout keeps it)
  const client = new MongoClient(
    uri,
    /serverSelectionTimeoutMS=/i.test(uri) ? {} : { serverSelectionTimeoutMS: 10_000 },
  );
  try {
    await client.connect();
    const db = client.db(database);
    const rooms = db.collection<LiveRoom>('rooms');
    const multis = db.collection<LiveRoom>('multirooms');
    // No automatic expiry for logs. Old code + game keys may collide after a room expires.
    const events = db.collection<LogEvent>('events');
    const games = db.collection<GameRecord>('games');
    const gamesV2 = db.collection<GameRecord>('gamesV2');
    await Promise.all([
      rooms.createIndex({ code: 1 }, { unique: true }),
      rooms.createIndex({ updatedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 }),
      multis.createIndex({ code: 1 }, { unique: true }),
      multis.createIndex({ updatedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 }),
      events.createIndex({ code: 1, game: 1, at: 1 }),
      events.createIndex({ type: 1, at: 1 }),
      games.createIndex({ code: 1, game: 1 }, { unique: true }),
      games.createIndex({ endedAt: 1 }),
      gamesV2.createIndex({ roomId: 1, game: 1 }, { unique: true }),
      gamesV2.createIndex({ endedAt: 1 }),
    ]);
    return { rooms, multis, events, games, gamesV2 };
  } catch (e) {
    await client.close().catch(() => {});
    throw e;
  }
}

/** Keep the connection scoped to one store and retry after failed initialization. */
export class MongoStore implements RoomStore {
  private readonly uri: string;
  private readonly database: string;
  private pending?: Promise<Collections>;

  constructor(uri: string, database: string) {
    this.uri = uri;
    this.database = database;
  }

  private connect() {
    this.pending ??= open(this.uri, this.database).catch((error: unknown) => {
      this.pending = undefined;
      throw error;
    });
    return this.pending;
  }

  /** The collection a room belongs in, and that of the other mode. */
  private async tables(room: LiveRoom): Promise<{ own: Collection<LiveRoom>; other: Collection<LiveRoom> }> {
    const { rooms, multis } = await this.connect();
    return kindOf(room) === 'multi' ? { own: multis, other: rooms } : { own: rooms, other: multis };
  }

  async insert(room: LiveRoom): Promise<boolean> {
    if (!canAllocate(room.code, kindOf(room))) return false;
    const { own, other } = await this.tables(room);
    // An older room may still use this ending. On a failed check, never assume the code is free.
    if (await other.findOne({ code: room.code }, { projection: { _id: 1 } })) return false;
    try {
      await own.insertOne({ ...room });
      return true;
    } catch (e) {
      if ((e as { code?: number }).code === 11000) return false;
      throw e;
    }
  }

  async get(code: string): Promise<Room | null> {
    const room = await (await this.connect()).rooms.findOne({ code }, { projection: { _id: 0 } });
    return room && !('players' in room) ? room : null;
  }

  async getMulti(code: string): Promise<MultiRoom | null> {
    const room = await (await this.connect()).multis.findOne({ code }, { projection: { _id: 0 } });
    return room && 'players' in room ? room : null;
  }

  private identity(room: LiveRoom) {
    return { code: room.code, roomId: room.roomId ?? { $exists: false } };
  }

  async replace(room: LiveRoom): Promise<boolean> {
    const { own } = await this.tables(room);
    const result = await own.updateOne(
      { ...this.identity(room), version: room.version, pollVersion: room.pollVersion ?? { $exists: false } },
      { $set: gameUpdate(room) },
    );
    return result.matchedCount === 1;
  }

  async touch(room: LiveRoom, seat: number, now: number): Promise<boolean> {
    // A delayed poll must not move a timestamp backwards or follow a seat across a color swap.
    const field = `seen.${seat}`;
    const { own } = await this.tables(room);
    const result = await own.updateOne(
      { ...this.identity(room), game: room.game, [field]: { $lt: now } },
      { $set: { [field]: now }, $inc: { pollVersion: 1 } },
    );
    return result.matchedCount === 1;
  }

  async watch(room: LiveRoom, key: string, now: number, drop: string[]): Promise<boolean> {
    const unset: Record<string, 1> = {};
    const stale: Record<string, number> = {};
    for (const k of drop) {
      const at = room.watchers?.[k];
      if (at === undefined) return false;
      unset[`watchers.${k}`] = 1;
      stale[`watchers.${k}`] = at;
    }
    // Recheck capacity and stale entries atomically. Two new spectators may have seen the last slot.
    const count = { $size: { $objectToArray: { $ifNull: ['$watchers', {}] } } };
    const field = `watchers.${key}`;
    const { own } = await this.tables(room);
    const result = await own.updateOne(
      {
        ...this.identity(room),
        ...stale,
        $or: [{ [field]: { $exists: true } }, { $expr: { $lt: [count, MAX_WATCHERS + drop.length] } }],
      },
      { $max: { [field]: now }, ...(drop.length ? { $unset: unset } : {}) },
    );
    return result.matchedCount === 1;
  }

  async log(event: LogEvent): Promise<void> {
    await (await this.connect()).events.insertOne({ ...event, env: deployEnv() });
  }

  async saveGame(game: GameRecord): Promise<void> {
    const { games, gamesV2 } = await this.connect();
    const collection = game.roomId ? gamesV2 : games;
    const filter = game.roomId ? { roomId: game.roomId, game: game.game } : { code: game.code, game: game.game };
    await collection.replaceOne(filter, { ...game, env: deployEnv() }, { upsert: true });
  }
}

/**
 * The variable that holds this deployment's MongoDB connection string. The real site
 * (production) reads MONGODB_URI. Everything else (Vercel previews such as the dev branch,
 * `vercel dev`, local runs) reads MONGODB_URI_DEV only, so test data cannot reach the real
 * database even when MONGODB_URI is set for every environment.
 */
export function mongoVar(env: NodeJS.ProcessEnv = process.env): 'MONGODB_URI' | 'MONGODB_URI_DEV' {
  return deployEnv(env) === 'production' ? 'MONGODB_URI' : 'MONGODB_URI_DEV';
}

/** This deployment's connection string (from mongoVar's variable), or undefined if it is unset or blank. */
export function mongoUri(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env[mongoVar(env)]?.trim() || undefined;
}

/** Only use a separate, explicitly named test database. Never silently switch a live deployment. */
export function mongoDatabase(env: NodeJS.ProcessEnv = process.env): string | undefined {
  if (deployEnv(env) === 'production') return 'gomoku';
  const name = env.MONGODB_DB_DEV?.trim();
  return name &&
    /^[a-z0-9_-]{1,63}$/i.test(name) &&
    !['gomoku', 'admin', 'local', 'config'].includes(name.toLowerCase())
    ? name
    : undefined;
}

/** A disabled online service must not prevent offline games or the photo service. */
export function defaultStore(env: NodeJS.ProcessEnv = process.env): RoomStore | null {
  if (env.ROOMS_DISABLED === 'true') return null;
  const uri = mongoUri(env);
  if (!uri) return deployEnv(env) === 'local' && !env.VERCEL ? new MemoryStore() : null;
  const database = mongoDatabase(env);
  return database ? new MongoStore(uri, database) : null;
}
