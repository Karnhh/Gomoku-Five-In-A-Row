// Where rooms live. On Vercel the Express app is a serverless function that
// keeps nothing between requests, so rooms must be in MongoDB. The real site
// reads MONGODB_URI and everything else reads MONGODB_URI_DEV (see mongoVar);
// without one (local development, tests) an in-memory map is used instead.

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
  /** like touch(), with a seat number instead of a colour */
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
    if (!current || current.version !== room.version) return false;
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
    if (!current || current.version !== room.version) return false;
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
    const i = this.games.findIndex((g) => g.code === game.code && g.game === game.game);
    if (i >= 0) this.games[i] = structuredClone(game);
    else this.games.push(structuredClone(game));
  }
}

/** The four collections the app uses. */
interface Collections {
  rooms: Collection<Room>;
  multis: Collection<MultiRoom>;
  events: Collection<LogEvent>;
  games: Collection<GameRecord>;
}

/** Connect, and make sure every index exists; on failure the client is closed again. */
async function open(uri: string): Promise<Collections> {
  // fail within 10 s rather than the driver's 30 s, well inside a serverless request's time limit
  // (a connection string that sets its own timeout keeps it)
  const client = new MongoClient(
    uri,
    /serverSelectionTimeoutMS=/i.test(uri) ? {} : { serverSelectionTimeoutMS: 10_000 },
  );
  try {
    await client.connect();
    const db = client.db('gomoku');
    const rooms = db.collection<Room>('rooms');
    const multis = db.collection<MultiRoom>('multirooms');
    // logs are kept: no TTL on these two collections
    const events = db.collection<LogEvent>('events');
    const games = db.collection<GameRecord>('games');
    await Promise.all([
      rooms.createIndex({ code: 1 }, { unique: true }),
      rooms.createIndex({ updatedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 }),
      multis.createIndex({ code: 1 }, { unique: true }),
      multis.createIndex({ updatedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 }),
      events.createIndex({ code: 1, game: 1, at: 1 }),
      events.createIndex({ type: 1, at: 1 }),
      games.createIndex({ code: 1, game: 1 }, { unique: true }),
      games.createIndex({ endedAt: 1 }),
    ]);
    return { rooms, multis, events, games };
  } catch (e) {
    await client.close().catch(() => {});
    throw e;
  }
}

/**
 * One connection per process, reused by every request (vital on serverless).
 * If connecting fails, the requests waiting for it answer 500 and the failure
 * is forgotten, so the next request tries again. It is always handled: an
 * unhandled failure would stop the whole server, and with it every room.
 */
function connect(uri: string): Promise<Collections> {
  const g = globalThis as unknown as { _gomokuMongo?: Promise<Collections> };
  if (!g._gomokuMongo) {
    const attempt = open(uri);
    g._gomokuMongo = attempt;
    attempt.catch(() => {
      if (g._gomokuMongo === attempt) g._gomokuMongo = undefined;
    });
  }
  return g._gomokuMongo;
}

/** MongoDB: rooms, 3–8 player rooms, events and games, each in its own collection. */
export class MongoStore implements RoomStore {
  private uri: string;

  constructor(uri: string) {
    this.uri = uri;
    // start connecting now, so the first request does not wait for all of it
    connect(uri).catch(() => {});
  }

  private get col(): Promise<Collection<Room>> {
    return connect(this.uri).then((c) => c.rooms);
  }
  private get multis(): Promise<Collection<MultiRoom>> {
    return connect(this.uri).then((c) => c.multis);
  }
  private get events(): Promise<Collection<LogEvent>> {
    return connect(this.uri).then((c) => c.events);
  }
  private get games(): Promise<Collection<GameRecord>> {
    return connect(this.uri).then((c) => c.games);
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
    const r = await (await this.col).replaceOne({ code: room.code, version: room.version }, next);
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
    const r = await (await this.multis).replaceOne({ code: room.code, version: room.version }, next);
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
    await (
      await this.games
    ).replaceOne({ code: game.code, game: game.game }, { ...game, env: deployEnv() }, { upsert: true });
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

/** MongoDB if this deployment's connection string is set (see mongoVar), otherwise memory. */
export function defaultStore(): RoomStore {
  const uri = mongoUri();
  return uri ? new MongoStore(uri) : new MemoryStore();
}
