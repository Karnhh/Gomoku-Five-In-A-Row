import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readBoardFromPicture, visionStatus } from './api.ts';
import { pictureSize } from './pictures.ts';

test('night shots and uploads use one pixel budget without enlarging small pictures', () => {
  assert.deepEqual(pictureSize(3840, 2160), { width: 1280, height: 720 });
  assert.deepEqual(pictureSize(2160, 3840), { width: 720, height: 1280 });
  assert.deepEqual(pictureSize(480, 320), { width: 480, height: 320 });
  assert.deepEqual(pictureSize(1, 4000), { width: 1, height: 1280 });
});

const sample = {
  board: Array(225).fill(0),
  toMove: 1,
  winner: null,
  disagreements: null,
  reading: { attempts: [], corners: null, stones: [] },
  suspects: [],
};

test('invalid readings cannot reach the board or details view', async (t) => {
  const malformed = [
    { ...sample, board: Array(225).fill(4) },
    { ...sample, suspects: [225] },
    ...[{ attempts: [null] }, { attempts: [{}] }, { corners: {} }, { stones: [{ cell: 3 }] }].map((values) => ({
      ...sample,
      reading: { ...sample.reading, ...values },
    })),
  ];
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) =>
    Response.json(init.method === 'POST' ? malformed.shift() : { vision: 'mock' }),
  );
  for (let i = malformed.length; i > 0; i--) {
    await assert.rejects(readBoardFromPicture({ image: 'fixture', previous: null, expectedMode: 'mock' }), {
      status: 502,
    });
  }
});

test('unavailable status is retried and never mistaken for off', async (t) => {
  const replies = [
    new Response('{}', { status: 503 }),
    Response.json({}),
    Response.json({ vision: 'off' }),
    Response.json({ vision: 'mock' }),
    Response.json({ vision: 'gemini', visionRestricted: true }),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  for (const expected of ['unreachable', 'unreachable', 'off', 'mock', 'restricted']) {
    assert.equal(await visionStatus(), expected);
  }
});

test('a different mode or failed health check prevents sending the picture', async (t) => {
  let writes = 0;
  const replies = [
    Response.json({ vision: 'gemini' }),
    Response.json({ vision: 'off' }),
    new Response('{}', { status: 503 }),
  ];
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    if (init.method === 'POST') writes++;
    return replies.shift();
  });
  for (const status of [409, 409, 0]) {
    await assert.rejects(readBoardFromPicture({ image: 'fixture', previous: null, expectedMode: 'mock' }), { status });
  }
  assert.equal(writes, 0);
});

test('a read sends the mode that the player saw and cannot follow a redirect', async (t) => {
  const previous = Array(225).fill(0);
  let body;
  let redirect;
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    if (init.method !== 'POST') return Response.json({ vision: 'mock' });
    body = JSON.parse(String(init.body));
    redirect = init.redirect;
    return Response.json(sample);
  });
  await readBoardFromPicture({ image: 'fixture', previous, expectedMode: 'mock' });
  assert.deepEqual(body, { image: 'fixture', previous, expectedMode: 'mock' });
  assert.equal(redirect, 'error');
});
