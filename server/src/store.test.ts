// Tests for the MongoDB store's connection handling, against an address where no database answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MongoStore } from './store.ts';

test('an unreachable database fails each request, retries on the next, and never stops the process', async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (e: unknown) => unhandled.push(e);
  process.on('unhandledRejection', onUnhandled);
  try {
    // port 1 refuses connections at once; the short timeout keeps the test quick
    const store = new MongoStore('mongodb://127.0.0.1:1/?serverSelectionTimeoutMS=300');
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
    delete (globalThis as { _gomokuMongo?: unknown })._gomokuMongo;
  }
});
