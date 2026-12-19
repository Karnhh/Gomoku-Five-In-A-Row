import assert from 'node:assert/strict';
import { test } from 'node:test';
import { call, roomProblem } from './api.ts';

test('only an explicit missing-room response signals expiry, never a proxy 404', async (t) => {
  const replies = [
    new Response('<h1>Not found</h1>', { status: 404 }),
    Response.json({ error: 'room not found' }, { status: 404 }),
    Response.json({ error: 'online rooms are unavailable' }, { status: 503 }),
    Response.json({ error: 'could not allocate a room code' }, { status: 503 }),
    new Response('<h1>Sign in</h1>'),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  for (const expected of ['network', 'notfound', 'disabled', 'network', 'network']) {
    await assert.rejects(call('GET', '/rooms/ABCDE'), (err: unknown) => roomProblem(err) === expected);
  }
});
