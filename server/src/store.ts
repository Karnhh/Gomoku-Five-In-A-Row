// Where rooms live. On Vercel the Express app is a serverless function that
// keeps nothing between requests, so rooms must be in MongoDB. The real site
// reads MONGODB_URI and everything else reads MONGODB_URI_DEV (see mongoVar).
// An in-memory map is available only in local development and tests.

import { MongoClient } from 'mongodb';
import type { Collection } from 'mongodb';
import type { Player } from '@gomoku/shared/rules';
import type { Room } from './game.ts';
import type { MultiRoom } from './multigame.ts';
import { deployEnv } from './log.ts';
import type { GameRecord, LogEvent } from './log.ts';

/** Storage for rooms and the analysis log. The routes only ever talk to this interface. */
export interface RoomStore {
  /** false if the code is already taken */
  insert(room: Room): Promise<boolean>;
  /** the room with this code, or null */
  get(code: string): Promise<Room | null>;
  /**
   * Compare-and-swap: write only if nobody else wrote since we read
   * (the stored version still equals room.version). Returns false on a conflict.
   */
  replace(room: Room): Promise<boolean>;
  /** record that a player polled; does not bump the version */
  touch(code: string, color: Player, now: number): Promise<void>;
  /** record that a spectator polled, and forget the ones in `drop`; does not bump the version */
  watch(code: string, key: string, now: number, drop: string[]): Promise<void>;
  // 3–8 player rooms: the same operations on their own collection (codes are unique across both)
  /** like insert() */
  insertMulti(room: MultiRoom): Promise<boolean>;
  /** like get() */
  getMulti(code: string): Promise<MultiRoom | null>;
  /** like replace() */
  replaceMulti(room: MultiRoom): Promise<boolean>;
  /** like touch(), with a seat number instead of a color */
  touchMulti(code: string, seat: number, now: number): Promise<void>;
  /** like watch() */
  watchMulti(code: string, key: string, now: number, drop: string[]): Promise<void>;
  /** append one event to the log */
  log(event: LogEvent): Promise<void>;
  /** store the summary of a finished game (once per room + game number) */
  saveGame(game: GameRecord): Promise<void>;
}

/** Everything in process memory: for tests and local development. Lost on restart. */
export class MemoryStore implements RoomStore {
  private rooms = new Map<string, Room>();
  private multis = new Map<string, MultiRoom>();
  /** the event log, kept so tests (and local development) can inspect it */
  events: LogEvent[] = [];
  /** the game summaries, likewise */
  games: GameRecord[] = [];

  async insert(room: Room): Promise<boolean> {
    if (this.rooms.has(room.code)) return false;
    this.rooms.set(room.code, structuredClone(room));
    return true;
  }

  async get(code: string): Promise<Room | null> {
    const room = this.rooms.get(code);
    return room ? structuredClone(room) : null;
  }

  async replace(room: Room): Promise<boolean> {
    const current = this.rooms.get(room.code);
    if (!current || current.roomId !== room.roomId || current.version !== room.version) return false;
    this.rooms.set(room.code, structuredClone({ ...room, version: room.version + 1, updatedAt: new Date() }));
    return true;
  }

  async touch(code: string, color: Player, now: number): Promise<void> {
    const room = this.rooms.get(code);
    if (room) room.seen[color] = now;
  }

  async watch(code: string, key: string, now: number, drop: string[]): Promise<void> {
    const room = this.rooms.get(code);
    if (!room) return;
    const watchers = { ...(room.watchers ?? {}), [key]: now };
    for (const k of drop) delete watchers[k];
    room.watchers = watchers;
  }

  async insertMulti(room: MultiRoom): Promise<boolean> {
    if (this.multis.has(room.code)) return false;
    this.multis.set(room.code, structuredClone(room));
    return true;
  }

  async getMulti(code: string): Promise<MultiRoom | null> {
    const room = this.multis.get(code);
    return room ? structuredClone(room) : null;
  }

  async replaceMulti(room: MultiRoom): Promise<boolean> {
    const current = this.multis.get(room.code);
    if (!current || current.roomId !== room.roomId || current.version !== room.version) return false;
    this.multis.set(room.code, structuredClone({ ...room, version: room.version + 1, updatedAt: new Date() }));
    return true;
  }

  async touchMulti(code: string, seat: number, now: number): Promise<void> {
    const room = this.multis.get(code);
    if (room) room.seen[seat] = now;
  }

  async watchMulti(code: string, key: string, now: number, drop: string[]): Promise<void> {
    const room = this.multis.get(code);
    if (!room) return;
    const watchers = { ...(room.watchers ?? {}), [key]: now };
    for (const k of drop) delete watchers[k];
    room.watchers = watchers;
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
  rooms: Collection<Room>;
  multis: Collection<MultiRoom>;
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
    const rooms = db.collection<Room>('rooms');
    const multis = db.collection<MultiRoom>('multirooms');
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
  private uri: string;
  private database: string;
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

  private get col(): Promise<Collection<Room>> {
    return this.connect().then((c) => c.rooms);
  }
  private get multis(): Promise<Collection<MultiRoom>> {
    return this.connect().then((c) => c.multis);
  }
  private get events(): Promise<Collection<LogEvent>> {
    return this.connect().then((c) => c.events);
  }

  async insert(room: Room): Promise<boolean> {
    try {
      await (await this.col).insertOne({ ...room });
      return true;
    } catch (e) {
      if ((e as { code?: number }).code === 11000) return false; // duplicate code
      throw e;
    }
  }

  async get(code: string): Promise<Room | null> {
    return (await this.col).findOne({ code }, { projection: { _id: 0 } }) as Promise<Room | null>;
  }

  async replace(room: Room): Promise<boolean> {
    const next: Room = { ...room, version: room.version + 1, updatedAt: new Date() };
    const r = await (
      await this.col
    ).replaceOne({ code: room.code, roomId: room.roomId ?? { $exists: false }, version: room.version }, next);
    return r.matchedCount === 1;
  }

  async touch(code: string, color: Player, now: number): Promise<void> {
    await (await this.col).updateOne({ code }, { $set: { [`seen.${color}`]: now } });
  }

  async watch(code: string, key: string, now: number, drop: string[]): Promise<void> {
    const unset: Record<string, 1> = {};
    for (const k of drop) unset[`watchers.${k}`] = 1;
    await (
      await this.col
    ).updateOne({ code }, { $set: { [`watchers.${key}`]: now }, ...(drop.length ? { $unset: unset } : {}) });
  }

  async insertMulti(room: MultiRoom): Promise<boolean> {
    try {
      await (await this.multis).insertOne({ ...room });
      return true;
    } catch (e) {
      if ((e as { code?: number }).code === 11000) return false;
      throw e;
    }
  }

  async getMulti(code: string): Promise<MultiRoom | null> {
    return (await this.multis).findOne({ code }, { projection: { _id: 0 } }) as Promise<MultiRoom | null>;
  }

  async replaceMulti(room: MultiRoom): Promise<boolean> {
    const next: MultiRoom = { ...room, version: room.version + 1, updatedAt: new Date() };
    const r = await (
      await this.multis
    ).replaceOne({ code: room.code, roomId: room.roomId ?? { $exists: false }, version: room.version }, next);
    return r.matchedCount === 1;
  }

  async touchMulti(code: string, seat: number, now: number): Promise<void> {
    await (await this.multis).updateOne({ code }, { $set: { [`seen.${seat}`]: now } });
  }

  async watchMulti(code: string, key: string, now: number, drop: string[]): Promise<void> {
    const unset: Record<string, 1> = {};
    for (const k of drop) unset[`watchers.${k}`] = 1;
    await (
      await this.multis
    ).updateOne({ code }, { $set: { [`watchers.${key}`]: now }, ...(drop.length ? { $unset: unset } : {}) });
  }

  async log(event: LogEvent): Promise<void> {
    await (await this.events).insertOne({ ...event, env: deployEnv() });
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
