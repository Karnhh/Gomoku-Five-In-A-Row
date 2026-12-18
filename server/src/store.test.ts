// Tests for the MongoDB store's connection handling, against an address where no database answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultStore, MemoryStore, mongoDatabase, MongoStore, mongoUri, mongoVar } from './store.ts';

test('an unreachable database fails each request, retries on the next, and never stops the process', async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (e: unknown) => unhandled.push(e);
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
    await new Promise((r) => setTimeout(r, 200));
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
