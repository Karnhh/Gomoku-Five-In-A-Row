import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RoomView } from '@gomoku/shared/room';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import { getRoom, sendReady } from './api.ts';
import { getMulti } from './multiApi.ts';
import { ApiError, roomProblem } from './roomTransport.ts';

test('a stalled poll expires as a network error before the presence window closes', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const request = t.mock.method(
    globalThis,
    'fetch',
    (_url: unknown, { signal }: RequestInit) =>
      new Promise<Response>((_, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason));
      }),
  );
  const poll = getRoom('ABCDE', null);
  const signal = request.mock.calls[0].arguments[1]?.signal;
  assert.ok(signal);
  t.mock.timers.tick(3_999);
  assert.equal(signal.aborted, false);
  t.mock.timers.tick(1);
  assert.equal(signal.aborted, true);
  await assert.rejects(
    poll,
    (err: unknown) => err instanceof ApiError && err.status === 0 && roomProblem(err) === 'network',
  );
});

test('a stalled response body times out without repeating a room action', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const request = t.mock.method(globalThis, 'fetch', async (_url: unknown, { signal }: RequestInit) => {
    const stream = new ReadableStream({
      start(controller) {
        signal?.addEventListener('abort', () => controller.error(signal.reason));
      },
    });
    return new Response(stream, { status: 409 });
  });
  const action = sendReady('ABCDE', 'token', true, 1);
  await Promise.resolve(); // Headers arrived, but the body is still pending.
  t.mock.timers.tick(10_000);
  assert.deepEqual(await action, { ok: false, status: 0, room: undefined });
  assert.equal(request.mock.callCount(), 1);
});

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
    await assert.rejects(getRoom('ABCDE', null), (err: unknown) => roomProblem(err) === expected);
  }
});

test('a room error code survives a wording change, but a wrong code or status cannot expire a seat', async (t) => {
  const replies = [
    Response.json({ code: 'ROOM_NOT_FOUND', error: 'gone' }, { status: 404 }),
    Response.json({ code: 'ROOMS_DISABLED' }, { status: 503 }),
    Response.json({ code: 'UNKNOWN', error: 'room not found' }, { status: 404 }),
    Response.json({ code: 'ROOM_NOT_FOUND' }, { status: 503 }),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  for (const expected of ['notfound', 'disabled', 'network', 'network']) {
    await assert.rejects(getRoom('ABCDE', null), (err: unknown) => roomProblem(err) === expected);
  }
});

const waiting: RoomView = {
  code: 'ABCDE',
  status: 'waiting',
  you: 1,
  moves: [],
  turn: 1,
  winner: null,
  reason: null,
  winLine: null,
  minutes: 5,
  clock: [300_000, 300_000],
  undoBy: null,
  rematchBy: null,
  joined: [true, false],
  ready: [],
  online: [true, false],
  pause: null,
  spectators: 0,
  game: 1,
  version: 0,
};

test('completed room requests clear their timeout', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(waiting));
  assert.deepEqual(await getRoom('ABCDE', null), waiting);
  t.mock.timers.runAll();
  assert.equal(request.mock.calls[0].arguments[1]?.signal?.aborted, false);
});

test('a successful HTTP status cannot pass invalid room data into the UI', async (t) => {
  const replies = [
    Response.json({ ...waiting, clock: [300_000] }),
    Response.json({ ...waiting, moves: [-1] }),
    Response.json(waiting),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  await assert.rejects(getRoom('ABCDE', null), /invalid response/);
  await assert.rejects(getRoom('ABCDE', null), /invalid response/);
  assert.deepEqual(await getRoom('ABCDE', null), waiting);
});

test('an action conflict exposes a room only if the endpoint accepts its shape', async (t) => {
  const replies = [
    Response.json({ room: { ...waiting, ready: [8] } }, { status: 409 }),
    Response.json({ room: waiting }, { status: 409 }),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  const first = await sendReady('ABCDE', 'token', true, 1);
  assert.deepEqual(first, { ok: false, status: 409, room: undefined });
  assert.deepEqual(await sendReady('ABCDE', 'token', true, 1), {
    ok: false,
    status: 409,
    room: waiting,
  });
});

test('multiplayer snapshots preserve older untimed rooms and require matching move owners', async (t) => {
  const legacy: MultiRoomView = {
    code: 'ABCDE',
    status: 'playing',
    players: 3,
    you: 1,
    host: 1,
    moves: [112],
    by: [1],
    turn: 2,
    out: [],
    winner: null,
    reason: null,
    winLine: null,
    first: 1,
    hostAway: false,
    joined: [false, true, true, true],
    ready: [],
    online: [false, true, true, true],
    skipped: 0,
    spectators: 0,
    game: 1,
    version: 5,
  };
  const replies = [
    Response.json(legacy),
    Response.json({ ...legacy, clock: [0, 180_000, 179_000, 180_000] }),
    Response.json({ ...legacy, by: [] }),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  assert.deepEqual(await getMulti('ABCDE', null), legacy);
  assert.deepEqual((await getMulti('ABCDE', null)).clock, [0, 180_000, 179_000, 180_000]);
  await assert.rejects(getMulti('ABCDE', null), /invalid response/);
});
