// What the API answers when something it needs lets it down: the database, the log, the free codes or the model.
import { beforeEach, test } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mockModel } from '@gomoku/ai/neuro-symbolic';
import type { ModelCall } from '@gomoku/ai/neuro-symbolic';
import { createApp } from './app.ts';
import { MemoryStore } from './memoryStore.ts';
import { startTestApi, testApi } from './testApi.ts';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
/** Words that must stay on the server. */
const SECRET = 'mongodb://user:password@host';

const store = new MemoryStore();
let model: ModelCall = mockModel();
let now = 0;
beforeEach(() => {
  now += 11 * 60_000; // every test has a limit of its own
});
const { call } = testApi(() =>
  createApp(
    store,
    () => now,
    () => ({ kind: 'gemini', model, models: ['fixture'] }),
  ),
);
const readPicture = () => call('POST', '/vision/read', undefined, { image: PNG, expectedMode: 'gemini' });

/** Keeps what the server prints out of the report of the tests, and hands it over. */
function printed(t: TestContext, method: 'error' | 'warn' = 'error'): () => string {
  const { mock } = t.mock.method(console, method, () => undefined);
  return () => mock.calls.flatMap((one) => one.arguments.map(String)).join(' ');
}

test('a database that breaks is a plain server error, and neither the answer nor the log says more', async (t) => {
  const log = printed(t);
  for (const name of ['insert', 'get', 'getMulti'] as const) {
    t.mock.method(store, name, async () => {
      throw new Error(SECRET);
    });
  }
  for (const [method, path] of [
    ['POST', '/rooms'],
    ['POST', '/multi'],
    ['GET', '/rooms/ABCDE'],
    ['GET', '/multi/ABCDE'],
    ['POST', '/rooms/ABCDE/move'],
  ] as const) {
    const { status, body } = await call(
      method,
      path,
      undefined,
      method === 'POST' ? { cell: 0, players: 3 } : undefined,
    );
    assert.deepEqual([status, body], [500, { error: 'server error' }], `${method} ${path}`);
  }
  assert.match(log(), /API request failed/);
  assert.ok(!log().includes(SECRET));
});

test('when no free code is found the visitor is asked to come back, and nothing is logged', async (t) => {
  const insert = t.mock.method(store, 'insert', async () => false);
  const before = store.events.length;
  for (const path of ['/rooms', '/multi']) {
    const reply = await call('POST', path, undefined, { players: 3 });
    assert.deepEqual([reply.status, reply.body], [503, { error: 'could not allocate a room code' }]);
  }
  assert.ok(insert.mock.callCount() > 2, 'it tried more than one code');
  assert.equal(store.events.length, before);
});

test('a log that cannot be written never stops a game', async (t) => {
  const log = printed(t);
  t.mock.method(store, 'log', async () => {
    throw new Error(SECRET);
  });
  const { status, body } = await call('POST', '/rooms');
  assert.equal(status, 201);
  assert.equal((await call('GET', `/rooms/${body.code}`, body.token)).body.you, body.color);
  assert.match(log(), /log write failed/);
  assert.ok(!log().includes(SECRET));
});

test('a model that breaks says only that the reading failed', async (t) => {
  const log = printed(t, 'warn');
  model = async () => {
    throw new Error(SECRET);
  };
  const { status, body } = await readPicture();
  assert.deepEqual([status, body], [500, { error: 'reading the picture failed' }]);
  assert.ok(!log().includes(SECRET));
});

test('a model that never answers is stopped when the time for a picture is over', async (t) => {
  printed(t, 'warn');
  const { setTimeout: later } = globalThis;
  let isStopped = false;
  model = (_messages, _format, signal) =>
    new Promise((_, reject) => {
      signal?.addEventListener('abort', () => {
        isStopped = true;
        reject(new Error('stopped'));
      });
    });
  // the minute of the server passes at once, all other times as usual
  t.mock.method(globalThis, 'setTimeout', (run: () => void, ms?: number) => later(run, ms && ms >= 50_000 ? 5 : ms));
  const { status, body } = await readPicture();
  assert.equal(status, 504);
  assert.match(body.error, /timed out/);
  assert.equal(isStopped, true);
});

test('a visitor who leaves stops the model, which nobody is waiting for any more', async () => {
  const stopped = new Promise<void>((done) => {
    model = (_messages, _format, signal) =>
      new Promise((_, reject) => {
        leave.abort();
        signal?.addEventListener('abort', () => {
          done();
          reject(new Error('stopped'));
        });
      });
  });
  const leave = new AbortController();
  const app = createApp(null, Date.now, () => ({ kind: 'mock', model, models: ['fixture'] }));
  const { server, origin } = await startTestApi(app);
  try {
    const reading = fetch(`${origin}/api/vision/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: PNG, expectedMode: 'mock' }),
      signal: leave.signal,
    });
    await assert.rejects(reading, { name: 'AbortError' });
    await stopped;
  } finally {
    server.close();
  }
});
