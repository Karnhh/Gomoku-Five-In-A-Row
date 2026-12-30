// Storage invariants and connection handling. The only MongoDB connection is to a closed port.
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { ROOM_CODE_ALPHABET } from '@gomoku/shared/room';
import { createRoom } from './game.ts';
import { createMultiRoom } from './multigame.ts';
import { MAX_WATCHERS } from './presence.ts';
import { canAllocate, newCode } from './roomCodes.ts';
import { defaultStore, mongoDatabase, mongoUri, mongoVar } from './defaultStore.ts';
import { MemoryStore } from './memoryStore.ts';
import { MongoStore } from './mongoStore.ts';

test('an unreachable database fails each request, retries on the next, and never stops the process', async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => unhandled.push(reason);
  process.on('unhandledRejection', onUnhandled);
  try {
    // port 1 refuses connections at once; the short timeout keeps the test quick
    const store = new MongoStore('mongodb://127.0.0.1:1/?serverSelectionTimeoutMS=300', 'test');
    const started = Date.now();
    await assert.rejects(store.get('ABCDE'));
    // the failure is forgotten, so this is a new attempt rather than the same cached error
    await assert.rejects(store.getMulti('ABCDE'));
    await assert.rejects(store.log({ type: 'create', code: 'ABCDE', game: 1, at: new Date(), color: 1 }));
    assert.ok(Date.now() - started < 10_000);
    // give any stray rejection a moment to surface
    await sleep(200);
    assert.deepEqual(unhandled, []);
  } finally {
    process.off('unhandledRejection', onUnhandled);
  }
});

test('only production reads MONGODB_URI; previews, vercel dev and local runs read MONGODB_URI_DEV', () => {
  const both = { MONGODB_URI: 'mongodb://real', MONGODB_URI_DEV: 'mongodb://dev' };
  assert.equal(mongoVar({ VERCEL_ENV: 'production' }), 'MONGODB_URI');
  assert.equal(mongoUri({ ...both, VERCEL_ENV: 'production' }), 'mongodb://real');
  for (const VERCEL_ENV of ['preview', 'development', undefined]) {
    assert.equal(mongoVar({ VERCEL_ENV }), 'MONGODB_URI_DEV');
    assert.equal(mongoUri({ ...both, VERCEL_ENV }), 'mongodb://dev');
  }
});

test('a deployment never falls back to the other database', () => {
  // a preview given only the real database's address keeps rooms in memory instead
  assert.equal(mongoUri({ VERCEL_ENV: 'preview', MONGODB_URI: 'mongodb://real' }), undefined);
  // and the real site ignores the dev address
  assert.equal(mongoUri({ VERCEL_ENV: 'production', MONGODB_URI_DEV: 'mongodb://dev' }), undefined);
  // a blank value counts as unset
  assert.equal(mongoUri({ MONGODB_URI_DEV: '  ' }), undefined);
});

test('a test URI without an isolated database cannot write to production', () => {
  const preview = { VERCEL_ENV: 'preview', MONGODB_URI_DEV: 'mongodb://example/gomoku' };
  assert.equal(mongoDatabase({ VERCEL_ENV: 'production', MONGODB_DB_DEV: 'elsewhere' }), 'gomoku');
  for (const name of [undefined, '', 'GoMoKu', 'admin', 'test/foo']) {
    assert.equal(defaultStore({ ...preview, MONGODB_DB_DEV: name }), null);
  }
  const ready = { ...preview, MONGODB_DB_DEV: 'gomoku_dev' };
  assert.equal(mongoDatabase(ready), 'gomoku_dev');
  assert.ok(defaultStore(ready) instanceof MongoStore);
  assert.equal(defaultStore({ ...ready, ROOMS_DISABLED: 'true' }), null);
  assert.equal(defaultStore({ VERCEL_ENV: 'preview' }), null);
  assert.ok(defaultStore({}) instanceof MemoryStore);
});

test('each possible final character belongs to one allocator, and only one create can win', async () => {
  const store = new MemoryStore();
  for (const last of ROOM_CODE_ALPHABET) {
    const code = `ABCD${last}`;
    const two = canAllocate(code, 'two');
    assert.notEqual(two, canAllocate(code, 'multi'));
    const a = createRoom({ code, hostToken: 'a', first: 'me', minutes: 0 }, 0);
    const b = createMultiRoom({ code, hostToken: 'b', players: 3 }, 0);
    const writes = await Promise.all([store.insert(a), store.insert(b), store.insert(a), store.insert(b)]);
    assert.deepEqual(writes, [two, !two, false, false]);
    assert.equal(!!(await store.get(code)), two);
    assert.equal(!!(await store.getMulti(code)), !two);
  }
});

test('a delayed poll cannot follow a player into the other seat on a rematch or move time backwards', async () => {
  const store = new MemoryStore();
  const room = createRoom({ code: newCode('two'), hostToken: 'a', first: 'me', minutes: 0 }, 0);
  await store.insert(room);
  assert.ok(await store.touch(room, { seat: 1, now: 4000 }));
  assert.equal(await store.touch(room, { seat: 1, now: 3000 }), false);
  const latest = await store.get(room.code);
  assert.ok(latest);
  assert.equal(latest.seen[1], 4000);
  assert.equal(latest.version, room.version);
  assert.equal(latest.updatedAt.getTime(), 0);
  assert.ok(await store.replace({ ...latest, game: 2, seen: { 1: 0, 2: 4000 } }));
  assert.equal(await store.touch(latest, { seat: 1, now: 8000 }), false);
  assert.deepEqual((await store.get(room.code))?.seen, { 1: 0, 2: 4000 });
});

test('a game write and delayed watcher cleanup preserve a spectator who just returned', async () => {
  const store = new MemoryStore();
  const room = createMultiRoom({ code: newCode('multi'), hostToken: 'a', players: 3 }, 0);
  room.watchers = { spectator: 1 };
  await store.insert(room);
  await store.watch(room, { key: 'spectator', now: 70000, drop: [] });
  await store.watch(room, { key: 'spectator', now: 60000, drop: [] });
  await store.watch(room, { key: 'other', now: 70001, drop: ['spectator'] });
  assert.ok(await store.replace({ ...room, ready: [1] }));
  assert.equal((await store.getMulti(room.code))?.watchers?.spectator, 70000);
});

test('simultaneous spectators cannot both fill the final free slot', async () => {
  const store = new MemoryStore();
  const room = createRoom({ code: newCode('two'), hostToken: 'a', first: 'me', minutes: 0 }, 0);
  room.watchers = Object.fromEntries(Array.from({ length: MAX_WATCHERS - 1 }, (_, i) => [i, 5000]));
  await store.insert(room);
  const writes = await Promise.all([
    store.watch(room, { key: 'a', now: 5000, drop: [] }),
    store.watch(room, { key: 'b', now: 5000, drop: [] }),
  ]);
  assert.equal(writes.filter(Boolean).length, 1);
  assert.equal(Object.keys((await store.get(room.code))?.watchers ?? {}).length, MAX_WATCHERS);
});
