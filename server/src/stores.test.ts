// What every store has to do with its rooms, whoever writes at the same moment. It is asked of the store in memory, and
// of a real MongoDB where MONGODB_TEST_URI names one (the GitHub job "database"). That one is emptied afterwards, so it
// must run on the same machine: these tests can never reach the database of a site.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { MongoClient } from 'mongodb';
import { ROOM_CODE_ALPHABET } from '@gomoku/shared/room';
import { point } from '@gomoku/shared/testPoint';
import { DAY_MS, SECOND_MS } from '@gomoku/shared/time';
import { createApp } from './app.ts';
import { createRoom } from './game.ts';
import { MemoryStore } from './memoryStore.ts';
import { MongoStore } from './mongoStore.ts';
import { createMultiRoom } from './multigame.ts';
import { MAX_WATCHERS } from './presence.ts';
import { canAllocate, newCode } from './roomCodes.ts';
import type { RoomStore } from './store.ts';
import { startTestApi } from './testApi.ts';

/** The rooms are as old as the tests: MongoDB deletes those that have been quiet for a day. */
const T0 = Date.now();

/** Two servers with the same rooms, as when Vercel runs more than one. */
interface Setup {
  open: () => Promise<[RoomStore, RoomStore]>;
  close: () => Promise<void>;
}

/** Both servers in one process. */
function inMemory(): Setup {
  const store = new MemoryStore();
  return { open: async () => [store, store], close: async () => {} };
}

const TEST_URI = process.env.MONGODB_TEST_URI;
const TEST_DATABASE = `gomoku_test_${process.pid}`;

/** Two connections to a database of its own, which is dropped at the end. */
function inMongo(uri: string): Setup {
  assert.match(
    uri,
    /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/,
    'the tests may only use a database on this machine',
  );
  const stores = [new MongoStore(uri, TEST_DATABASE), new MongoStore(uri, TEST_DATABASE)] as const;
  return {
    open: async () => [...stores],
    async close() {
      await withDatabase(uri, (client) => client.db(TEST_DATABASE).dropDatabase());
      await Promise.all(stores.map((store) => store.close()));
    },
  };
}

/** Looks into the database itself. */
async function withDatabase<T>(uri: string, look: (client: MongoClient) => Promise<T>): Promise<T> {
  const client = new MongoClient(uri);
  try {
    return await look(client);
  } finally {
    await client.close();
  }
}

const SETUPS: [string, Setup][] = [['memory', inMemory()]];
if (TEST_URI) SETUPS.push(['MongoDB', inMongo(TEST_URI)]);

for (const [name, setup] of SETUPS) {
  void describe(`rooms in ${name}`, () => {
    let one: RoomStore;
    let two: RoomStore;
    before(async () => {
      [one, two] = await setup.open();
    });
    after(setup.close);

    const newRoom = () => createRoom({ code: newCode('two'), hostToken: 'a', first: 'me', minutes: 0 }, T0);
    const newMultiRoom = () => createMultiRoom({ code: newCode('multi'), hostToken: 'a', players: 3 }, T0);

    test('a room comes back as it was stored, and a write gives it the next version', async () => {
      const room = { ...newRoom(), roomId: 'one', moves: [112, 113], since: { game: 1, turn: 3 } };
      assert.ok(await one.insert(room));
      assert.deepEqual(await two.get(room.code), room);
      assert.equal(await two.getMulti(room.code), null);
      assert.ok(await two.replace({ ...room, moves: [112] }));
      const stored = await one.get(room.code);
      assert.deepEqual([stored?.moves, stored?.version, stored?.since], [[112], 1, { game: 1, turn: 3 }]);
      assert.ok(stored && stored.updatedAt.getTime() >= T0);
      const multi = { ...newMultiRoom(), roomId: 'two' };
      assert.ok(await one.insert(multi));
      assert.deepEqual(await two.getMulti(multi.code), multi);
    });

    test('of several writes at once exactly one wins', async () => {
      const room = newRoom();
      await one.insert(room);
      const writes = [one, two, one, two].map((store, cell) => store.replace({ ...room, moves: [cell] }));
      const won = await Promise.all(writes);
      assert.equal(won.filter(Boolean).length, 1);
      const stored = await one.get(room.code);
      assert.deepEqual([stored?.version, stored?.moves], [1, [won.indexOf(true)]]);
    });

    test('each possible final character belongs to one allocator, and only one create can win', async () => {
      await Promise.all(
        [...ROOM_CODE_ALPHABET].map(async (last) => {
          const code = `ABCD${last}`;
          const isTwo = canAllocate(code, 'two');
          assert.notEqual(isTwo, canAllocate(code, 'multi'));
          const room = { ...newRoom(), code };
          const multi = { ...newMultiRoom(), code };
          const [first, second, third, fourth] = await Promise.all([
            one.insert(room),
            one.insert(multi),
            two.insert(room),
            two.insert(multi),
          ]);
          assert.deepEqual([first !== third, second !== fourth], [isTwo, !isTwo]);
          assert.equal(!!(await one.get(code)), isTwo);
          assert.equal(!!(await two.getMulti(code)), !isTwo);
        }),
      );
    });

    test('a delayed poll cannot follow a player into the other seat on a rematch or move time backwards', async () => {
      const room = newRoom();
      await one.insert(room);
      assert.ok(await one.touch(room, { seat: 1, now: T0 + 4000 }));
      assert.equal(await two.touch(room, { seat: 1, now: T0 + 3000 }), false);
      const latest = await two.get(room.code);
      assert.ok(latest);
      assert.equal(latest.seen[1], T0 + 4000);
      assert.equal(latest.version, room.version);
      assert.equal(latest.updatedAt.getTime(), T0);
      // whoever decided something on the room before that poll has to look again
      assert.equal(await one.replace(room), false);
      assert.ok(await two.replace({ ...latest, game: 2, seen: { 1: 0, 2: T0 + 4000 } }));
      assert.equal(await one.touch(latest, { seat: 1, now: T0 + 8000 }), false);
      assert.deepEqual((await one.get(room.code))?.seen, { 1: 0, 2: T0 + 4000 });
    });

    test('a game write and delayed watcher cleanup preserve a spectator who just returned', async () => {
      const room = { ...newMultiRoom(), watchers: { spectator: 1 } };
      await one.insert(room);
      await one.watch(room, { key: 'spectator', now: 70_000, drop: [] });
      await two.watch(room, { key: 'spectator', now: 60_000, drop: [] });
      await two.watch(room, { key: 'other', now: 70_001, drop: ['spectator'] });
      assert.ok(await one.replace({ ...room, ready: [1] }));
      assert.equal((await two.getMulti(room.code))?.watchers?.spectator, 70_000);
    });

    test('simultaneous spectators cannot both fill the final free slot', async () => {
      const watchers = Object.fromEntries(Array.from({ length: MAX_WATCHERS - 1 }, (_, i) => [`w${i}`, 5000]));
      const room = { ...newRoom(), watchers };
      await one.insert(room);
      const writes = await Promise.all([
        one.watch(room, { key: 'a', now: 5000, drop: [] }),
        two.watch(room, { key: 'b', now: 5000, drop: [] }),
      ]);
      assert.equal(writes.filter(Boolean).length, 1);
      assert.equal(Object.keys((await one.get(room.code))?.watchers ?? {}).length, MAX_WATCHERS);
    });

    test('players on two servers join, confirm and move at the same moment, and see one game', async () => {
      const apps = await Promise.all([one, two].map((store) => startTestApi(createApp(store))));
      const servers: Server[] = apps.map(({ server }) => server);
      try {
        const call = async (at: number, path: string, token?: string, body?: object) => {
          const reply = await fetch(`${apps[at % 2].origin}/api/multi${path}`, {
            method: body ? 'POST' : 'GET',
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: body && JSON.stringify(body),
          });
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the test knows the replies it expects
          return { status: reply.status, body: (await reply.json()) as any };
        };
        const { code, token } = (await call(0, '', undefined, { players: 8, minutes: 3 })).body;
        const guests = Array.from({ length: 7 }, (_, i) => String(i + 1).repeat(32));
        const joined = await Promise.all(guests.map((guest, i) => call(i, `/${code}/join`, guest, {})));
        assert.deepEqual(joined.map((reply) => reply.body.seat).sort(), [2, 3, 4, 5, 6, 7, 8]);
        const everyone = [token, ...guests];
        const ready = await Promise.all(
          everyone.map((player, i) => call(i, `/${code}/ready`, player, { ready: true, game: 1 })),
        );
        assert.deepEqual(new Set(ready.map((reply) => reply.status)), new Set([200]));
        const { version } = (await call(1, `/${code}`, token)).body;
        // the first player taps in two tabs
        const moves = await Promise.all(
          ['H8', 'H9'].map((label, i) => call(i, `/${code}/move`, token, { cell: point(label), version })),
        );
        assert.deepEqual(moves.map((reply) => reply.status).sort(), [200, 409]);
        const [seenByOne, seenByTwo] = await Promise.all([0, 1].map((at) => call(at, `/${code}`)));
        assert.deepEqual([seenByOne.body.moves, seenByOne.body.turn], [seenByTwo.body.moves, 2]);
        assert.equal(seenByOne.body.moves.length, 1);
      } finally {
        for (const server of servers) server.close();
      }
    });

    test('the summary of a game is kept once, however often it is written', async () => {
      const game = {
        code: 'ABCDE',
        roomId: 'summary',
        game: 1,
        minutes: 0,
        moves: [112],
        labels: ['H8'],
        plies: 1,
        winner: 1,
        reason: 'resign' as const,
        startedAt: new Date(T0),
        endedAt: new Date(T0),
        durationMs: 0,
      };
      // MongoDB may turn one of the two away; the server only reports that (roomRoutes.ts)
      const saved = await Promise.allSettled([one.saveGame(game), two.saveGame(game)]);
      assert.ok(saved.some(({ status }) => status === 'fulfilled'));
      await two.saveGame({ ...game, durationMs: 5 });
      const kept =
        one instanceof MemoryStore
          ? one.games.filter(({ roomId }) => roomId === 'summary')
          : await withDatabase(TEST_URI!, (client) =>
              client.db(TEST_DATABASE).collection('gamesV2').find({ roomId: 'summary' }).toArray(),
            );
      assert.deepEqual(
        kept.map(({ durationMs }) => durationMs),
        [5],
      );
    });
  });
}

test('MongoDB forgets a room after a quiet day', { skip: !TEST_URI && 'no database on this machine' }, async () => {
  const setup = inMongo(TEST_URI!);
  const [store] = await setup.open();
  await store.get('ABCDE'); // connects, which makes the indexes
  const indexes = await withDatabase(TEST_URI!, (client) =>
    Promise.all(['rooms', 'multirooms'].map((name) => client.db(TEST_DATABASE).collection(name).indexes())),
  );
  await setup.close();
  for (const list of indexes) {
    const expiring = list.filter(({ expireAfterSeconds }) => expireAfterSeconds !== undefined);
    assert.deepEqual(
      expiring.map(({ key, expireAfterSeconds }) => [key, expireAfterSeconds]),
      [[{ updatedAt: 1 }, DAY_MS / SECOND_MS]],
    );
  }
});
