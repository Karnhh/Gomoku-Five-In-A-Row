// The store of the deployed server: rooms and logs in MongoDB, so that every instance of the server sees the same.
import { MongoClient, MongoServerError } from 'mongodb';
import type { Collection, Db } from 'mongodb';
import { DAY_MS, SECOND_MS } from '@gomoku/shared/time';
import { deployEnv } from './deployment.ts';
import type { Room } from './game.ts';
import type { GameRecord, LogEvent } from './log.ts';
import type { MultiRoom } from './multigame.ts';
import { MAX_WATCHERS } from './presence.ts';
import { canAllocate } from './roomCodes.ts';
import type { Act } from './roomResult.ts';
import { asMulti, asTwo, gameUpdate, kindOf } from './store.ts';
import type { LiveRoom, RoomStore, Watch } from './store.ts';

/** The code MongoDB gives when a unique index already has the value. */
const DUPLICATE_KEY = 11_000;
/** Quiet rooms are deleted after a day. */
const ROOM_TTL_S = DAY_MS / SECOND_MS;
/** Fail well inside a serverless request's time limit, rather than after the driver's 30 s. */
const CONNECT_LIMIT_MS = 10 * SECOND_MS;

/** Legacy game summaries retain their original unique index. */
interface Collections {
  client: MongoClient;
  rooms: Collection<LiveRoom>;
  multis: Collection<LiveRoom>;
  events: Collection<LogEvent>;
  games: Collection<GameRecord>;
  gamesV2: Collection<GameRecord>;
}

/** The names of the collections in the database. */
const collectionsOf = (client: MongoClient, db: Db): Collections => ({
  client,
  rooms: db.collection<LiveRoom>('rooms'),
  multis: db.collection<LiveRoom>('multirooms'),
  events: db.collection<LogEvent>('events'),
  games: db.collection<GameRecord>('games'),
  gamesV2: db.collection<GameRecord>('gamesV2'),
});

/** Indexes for finding rooms and games quickly, for codes that are never given twice, and for forgetting quiet rooms. */
const createIndexes = ({ rooms, multis, events, games, gamesV2 }: Collections) =>
  Promise.all([
    ...[rooms, multis].flatMap((collection) => [
      collection.createIndex({ code: 1 }, { unique: true }),
      collection.createIndex({ updatedAt: 1 }, { expireAfterSeconds: ROOM_TTL_S }),
    ]),
    // No automatic expiry for logs. Old code + game keys may collide after a room expires.
    events.createIndex({ code: 1, game: 1, at: 1 }),
    events.createIndex({ type: 1, at: 1 }),
    games.createIndex({ code: 1, game: 1 }, { unique: true }),
    games.createIndex({ endedAt: 1 }),
    gamesV2.createIndex({ roomId: 1, game: 1 }, { unique: true }),
    gamesV2.createIndex({ endedAt: 1 }),
  ]);

/** Connect, and make sure every index exists; on failure the client is closed again. */
async function open(uri: string, database: string): Promise<Collections> {
  // a connection string that sets its own timeout keeps it
  const ownLimit = /serverSelectionTimeoutMS=/i.test(uri);
  const client = new MongoClient(uri, ownLimit ? {} : { serverSelectionTimeoutMS: CONNECT_LIMIT_MS });
  try {
    await client.connect();
    const collections = collectionsOf(client, client.db(database));
    await createIndexes(collections);
    return collections;
  } catch (error) {
    await client.close().catch(() => {}); // the first error says more
    throw error;
  }
}

/** Finds the room only if it is still the one the caller has seen. */
const identity = (room: LiveRoom) => ({ code: room.code, roomId: room.roomId ?? { $exists: false } });

/** Keep the connection scoped to one store and retry after failed initialization. */
export class MongoStore implements RoomStore {
  private readonly uri: string;
  private readonly database: string;
  private pending?: Promise<Collections>;

  constructor(uri: string, database: string) {
    this.uri = uri;
    this.database = database;
  }

  /** The collections, over one connection that every call shares. */
  private connect(): Promise<Collections> {
    this.pending ??= open(this.uri, this.database).catch((error: unknown) => {
      this.pending = undefined;
      throw error;
    });
    return this.pending;
  }

  /** Ends the connection. A server keeps it for as long as it runs; a test has to come to an end. */
  async close(): Promise<void> {
    const opened = await this.pending?.catch(() => undefined);
    this.pending = undefined;
    await opened?.client.close();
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
    } catch (error) {
      if (error instanceof MongoServerError && error.code === DUPLICATE_KEY) return false;
      throw error;
    }
  }

  async get(code: string): Promise<Room | null> {
    const { rooms } = await this.connect();
    return asTwo(await rooms.findOne({ code }, { projection: { _id: 0 } }));
  }

  async getMulti(code: string): Promise<MultiRoom | null> {
    const { multis } = await this.connect();
    return asMulti(await multis.findOne({ code }, { projection: { _id: 0 } }));
  }

  async replace(room: LiveRoom): Promise<boolean> {
    const { own } = await this.tables(room);
    const result = await own.updateOne(
      { ...identity(room), version: room.version, pollVersion: room.pollVersion ?? { $exists: false } },
      { $set: gameUpdate(room) },
    );
    return result.matchedCount === 1;
  }

  async touch(room: LiveRoom, { seat, now }: Act): Promise<boolean> {
    // A delayed poll must not move a timestamp backwards or follow a seat across a color swap.
    const field = `seen.${seat}`;
    const { own } = await this.tables(room);
    const result = await own.updateOne(
      { ...identity(room), game: room.game, [field]: { $lt: now } },
      { $set: { [field]: now }, $inc: { pollVersion: 1 } },
    );
    return result.matchedCount === 1;
  }

  async watch(room: LiveRoom, { key, now, drop }: Watch): Promise<boolean> {
    const lastPolls = drop.map((gone) => [`watchers.${gone}`, room.watchers?.[gone]] as const);
    if (lastPolls.some(([, at]) => at === undefined)) return false;
    // Recheck capacity and stale entries atomically. Two new spectators may have seen the last slot.
    const count = { $size: { $objectToArray: { $ifNull: ['$watchers', {}] } } };
    const field = `watchers.${key}`;
    const forget = Object.fromEntries(lastPolls.map(([name]) => [name, 1] as const));
    const { own } = await this.tables(room);
    const result = await own.updateOne(
      {
        ...identity(room),
        ...Object.fromEntries(lastPolls),
        $or: [{ [field]: { $exists: true } }, { $expr: { $lt: [count, MAX_WATCHERS + drop.length] } }],
      },
      { $max: { [field]: now }, ...(drop.length ? { $unset: forget } : {}) },
    );
    return result.matchedCount === 1;
  }

  async log(event: LogEvent): Promise<void> {
    const { events } = await this.connect();
    await events.insertOne({ ...event, env: deployEnv() });
  }

  async saveGame(game: GameRecord): Promise<void> {
    const { games, gamesV2 } = await this.connect();
    const record = { ...game, env: deployEnv() };
    const { roomId, code, game: number } = game;
    if (roomId) await gamesV2.replaceOne({ roomId, game: number }, record, { upsert: true });
    else await games.replaceOne({ code, game: number }, record, { upsert: true });
  }
}
