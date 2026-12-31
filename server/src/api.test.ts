// End-to-end over real HTTP: two-player rooms, logging and health, against the in-memory store.
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { point } from '@gomoku/shared/testPoint';
import { createApp } from './app.ts';
import { MemoryStore } from './memoryStore.ts';
import { loggedIn, testApi } from './testApi.ts';

const store = new MemoryStore();
const logged = loggedIn(store);
let now = 1_000_000;

const { call } = testApi(() =>
  createApp(
    store,
    () => now,
    () => ({ kind: 'off', model: null, models: [] }),
  ),
);

const ready = (code: string, token: string, value = true, game = 1) =>
  call('POST', `/rooms/${code}/ready`, token, { ready: value, game });

async function startGame(minutes: number) {
  const { code, token: host } = (await call('POST', '/rooms', undefined, { first: 'me', minutes })).body;
  const guest = (await call('POST', `/rooms/${code}/join`)).body.token;
  assert.equal((await ready(code, host)).body.status, 'waiting');
  assert.equal((await ready(code, guest)).body.status, 'playing');
  return { code, host, guest };
}

test('health', async () => {
  const reply = await call('GET', '/health');
  assert.deepEqual(reply.body, { ok: true, store: 'memory', env: 'local', vision: 'off', visionModels: [] });
});

test('only seated players can confirm, cancel or start the game by confirming together', async () => {
  const { code, token: host } = (await call('POST', '/rooms', undefined, { first: 'me', minutes: 3 })).body;
  const path = `/rooms/${code}`;
  const guest = (await call('POST', `${path}/join`)).body.token;
  for (const body of [{}, { ready: 'false', game: 1 }, { ready: true }, { ready: true, game: 1.5 }]) {
    assert.equal((await call('POST', `${path}/ready`, host, body)).status, 400);
  }
  assert.equal((await call('POST', `${path}/ready`, host, { ready: true, game: 2 })).status, 409);
  assert.equal((await ready(code, 'a'.repeat(32))).status, 403);

  const first = await ready(code, guest);
  assert.deepEqual(first.body.ready, [2]);
  assert.equal((await ready(code, guest)).body.version, first.body.version);
  assert.deepEqual((await call('GET', path)).body.ready, [2]);
  assert.deepEqual((await ready(code, guest, false)).body.ready, []);
  now += 200_000;
  const waiting = (await call('GET', path, host)).body;
  assert.equal(waiting.status, 'waiting');
  assert.deepEqual(waiting.clock, [180_000, 180_000]);
  assert.equal((await call('POST', `${path}/move`, host, { cell: point('H8') })).status, 409);

  const replies = await Promise.all([ready(code, host), ready(code, guest)]);
  assert.deepEqual(replies.map((reply) => reply.body.status).sort(), ['playing', 'waiting']);
  assert.equal((await ready(code, guest)).status, 409);
  assert.deepEqual((await call('GET', path, guest)).body.clock, [180_000, 180_000]);
  assert.equal(logged(code, 'start').length, 1);
});

test('only the requester can cancel a pending rematch for the next game', async () => {
  const { code, host, guest } = await startGame(0);
  const path = `/rooms/${code}`;
  await call('POST', `${path}/resign`, guest);
  await call('POST', `${path}/rematch`, host);
  assert.equal((await ready(code, host, false, 1)).status, 409);
  assert.equal((await ready(code, guest, true, 2)).status, 409);
  assert.equal((await ready(code, 'a'.repeat(32), false, 2)).status, 403);
  assert.equal((await ready(code, guest, false, 2)).body.rematchBy, 1);
  const cancelled = (await ready(code, host, false, 2)).body;
  assert.deepEqual([cancelled.status, cancelled.game, cancelled.rematchBy], ['finished', 1, null]);
  assert.equal((await ready(code, host, false, 2)).body.version, cancelled.version);
  const next = (await call('POST', `${path}/rematch`, guest)).body;
  assert.deepEqual([next.status, next.rematchBy], ['finished', 2]);
});

test('a room has two seats, which their keys open again, and everyone else watches', async () => {
  const created = await call('POST', '/rooms', undefined, { first: 'me', minutes: 5 });
  assert.equal(created.status, 201);
  const { code, token: host } = created.body;
  assert.match(code, /^[A-HJ-NP-Z2-9]{5}$/);
  assert.equal(created.body.color, 1);

  assert.equal((await call('GET', `/rooms/${code}`, host)).body.status, 'waiting');
  assert.equal((await call('GET', '/rooms/ZZZZZ')).status, 404);
  // codes are case-insensitive
  assert.equal((await call('GET', `/rooms/${code.toLowerCase()}`)).status, 200);

  const joined = await call('POST', `/rooms/${code}/join`);
  const guest = joined.body.token;
  assert.equal(joined.body.color, 2);
  // refreshing the page re-joins with the same token and keeps the seat
  assert.deepEqual((await call('POST', `/rooms/${code}/join`, guest)).body, { token: guest, color: 2 });
  // a third visitor only watches
  assert.deepEqual((await call('POST', `/rooms/${code}/join`)).body, { spectator: true });
});

test('a full game between two players, with a spectator watching', async () => {
  const { code, host, guest } = await startGame(5);
  const place = (token: string | undefined, label: string) =>
    call('POST', `/rooms/${code}/move`, token, { cell: point(label) });
  // the spectator and a stranger with a made-up token cannot move
  assert.equal((await place(undefined, 'H8')).status, 403);
  assert.equal((await place('nope', 'H8')).status, 403);
  // white cannot move first
  assert.equal((await place(guest, 'H8')).status, 409);

  const blacks = ['D8', 'E8', 'F8', 'G8'];
  const whites = ['D9', 'E9', 'F9', 'G9'];
  for (let i = 0; i < 4; i++) {
    now += 1000;
    assert.equal((await place(host, blacks[i])).status, 200);
    now += 1000;
    assert.equal((await place(guest, whites[i])).status, 200);
  }
  // taking an occupied point is rejected
  assert.equal((await place(host, 'D9')).status, 400);

  const seen = (await call('GET', `/rooms/${code}`)).body; // spectator view
  assert.equal(seen.you, null);
  assert.equal(seen.moves.length, 8);
  assert.deepEqual(seen.clock, [296_000, 296_000]);
  assert.equal('tokens' in seen, false);

  const won = await place(host, 'H8');
  assert.equal(won.body.status, 'finished');
  assert.equal(won.body.winner, 1);
  assert.equal(won.body.winLine.length, 5);

  // rematch: both ask, colors swap
  assert.equal((await call('POST', `/rooms/${code}/rematch`, guest)).body.rematchBy, 2);
  const again = await call('POST', `/rooms/${code}/rematch`, host);
  assert.equal(again.body.status, 'playing');
  assert.equal(again.body.you, 2);
  assert.equal((await call('GET', `/rooms/${code}`, guest)).body.you, 1);
});

test('undo request and answer over HTTP', async () => {
  const { code, host, guest } = await startGame(0);
  await call('POST', `/rooms/${code}/move`, host, { cell: point('H8') });
  assert.equal((await call('POST', `/rooms/${code}/undo`, host, { action: 'what' })).status, 400);
  assert.equal((await call('POST', `/rooms/${code}/undo`, host, { action: 'request' })).body.undoBy, 1);
  assert.equal((await call('GET', `/rooms/${code}`, guest)).body.undoBy, 1);
  const reply = await call('POST', `/rooms/${code}/undo`, guest, { action: 'accept' });
  assert.deepEqual(reply.body.moves, []);
  assert.equal(reply.body.turn, 1);
});

test('the clock is enforced by the server, even if nobody moves', async () => {
  const { code, host, guest } = await startGame(3);
  now += 179_000;
  assert.equal((await call('GET', `/rooms/${code}`, guest)).body.status, 'playing');
  now += 2000;
  // black tries to move after the flag fell
  const late = await call('POST', `/rooms/${code}/move`, host, { cell: point('H8') });
  assert.equal(late.status, 409);
  const seen = (await call('GET', `/rooms/${code}`, guest)).body;
  assert.equal(seen.status, 'finished');
  assert.equal(seen.winner, 2);
  assert.equal(seen.reason, 'time');
  assert.deepEqual(seen.moves, []);
});

test('presence: a player who stops polling shows as offline', async () => {
  const { code, token: host } = (await call('POST', '/rooms', undefined, { first: 'me', minutes: 0 })).body;
  const guest = (await call('POST', `/rooms/${code}/join`)).body.token;
  assert.deepEqual((await call('GET', `/rooms/${code}`, host)).body.online, [true, true]);
  now += 10_000;
  assert.deepEqual((await call('GET', `/rooms/${code}`, host)).body.online, [true, false]);
  assert.deepEqual((await call('GET', `/rooms/${code}`, guest)).body.online, [true, true]);
});

test('bad options fall back to defaults', async () => {
  const { code, token } = (await call('POST', '/rooms', undefined, { first: 'banana', minutes: 999 })).body;
  assert.equal((await call('GET', `/rooms/${code}`, token)).body.minutes, 5);
});

/** What the page sends about the advisor with a move. */
const ADVICE = {
  on: true,
  timeMs: 1000,
  rank: 1,
  shown: 14,
  depth: 7,
  best: point('H8'),
  score: 296,
  changes: 0,
  stops: 0,
  done: true,
};
const NO_ADVICE = {
  on: false,
  timeMs: null,
  rank: null,
  shown: null,
  depth: null,
  best: null,
  score: null,
  changes: null,
  stops: null,
  done: null,
};

/** A game of four moves, each with something else about the advisor. */
async function playWithAdvice() {
  const { code, host, guest } = await startGame(5);
  const place = (token: string, label: string, more = {}) =>
    call('POST', `/rooms/${code}/move`, token, { cell: point(label), ...more });
  // black follows the top suggestion after 3 s of thinking
  now += 3000;
  await place(host, 'H8', { advice: ADVICE });
  // white plays with advice off, and sends junk that must not reach the log
  now += 2000;
  await place(guest, 'H9', { advice: { on: false, rank: 3, token: 'secret' } });
  // black ignores the suggestions: the point was not on the list. They changed the time twice, pressed Stop
  // once, and moved before the search finished
  now += 1000;
  const ignored = { timeMs: 10000, rank: null, depth: 9, best: point('G8'), score: -40.6 };
  await place(host, 'A1', { advice: { ...ADVICE, ...ignored, changes: 2, stops: 1, done: false } });
  // no advice field at all (an old client)
  await place(guest, 'H10');
  // a rejected move is not logged
  await place(guest, 'H11');
  return { code, host, guest };
}

test('every stone placed is logged, with what the advisor was showing', async () => {
  const { code } = await playWithAdvice();
  const moves = logged(code, 'move');
  assert.deepEqual(
    moves.map((event) => [event.ply, event.label, event.color]),
    [
      [1, 'H8', 1],
      [2, 'H9', 2],
      [3, 'A1', 1],
      [4, 'H10', 2],
    ],
  );
  const [followed, without, ignored, old] = moves;
  assert.deepEqual(followed.advice, ADVICE);
  assert.equal(followed.thinkMs, 3000);
  assert.deepEqual(followed.clock, [297_000, 300_000]);
  assert.deepEqual(without.advice, NO_ADVICE);
  assert.equal(without.thinkMs, 2000);
  assert.equal(ignored.advice?.rank, null);
  assert.equal(ignored.advice?.timeMs, 10000);
  assert.equal(ignored.advice?.score, -41);
  assert.deepEqual([ignored.advice?.changes, ignored.advice?.stops, ignored.advice?.done], [2, 1, false]);
  assert.equal(ignored.adviceBest, 'G8');
  assert.equal(old.advice?.on, false);
});

test('undoing and resigning are logged in order, no key gets into the log, and the game is kept', async () => {
  const { code, host, guest } = await playWithAdvice();
  await call('POST', `/rooms/${code}/undo`, guest, { action: 'request' });
  await call('POST', `/rooms/${code}/undo`, host, { action: 'accept' });
  await call('POST', `/rooms/${code}/resign`, host);
  assert.deepEqual(
    logged(code).map((event) => event.type),
    ['create', 'join', 'start', 'move', 'move', 'move', 'move', 'undo_request', 'undo_accept', 'resign', 'finish'],
  );
  const text = JSON.stringify(logged(code));
  assert.equal(text.includes(host) || text.includes(guest) || text.includes('secret'), false);

  const game = store.games.find((played) => played.code === code)!;
  assert.ok(game.roomId);
  assert.ok(logged(code).every((event) => event.roomId === game.roomId));
  assert.deepEqual(game.labels, ['H8', 'H9', 'A1']); // the undone H10 is gone from the final record
  assert.equal(game.winner, 2);
  assert.equal(game.reason, 'resign');
  assert.equal(game.game, 1);
  assert.equal(game.durationMs, 6000);

  const history = new MemoryStore();
  await history.saveGame(game);
  await history.saveGame({ ...game, roomId: 'new-room' });
  await history.saveGame({ ...game, roomId: 'new-room' });
  assert.equal(history.games.length, 2);
});

test('a rematch is logged once, as part of the next game', async () => {
  const { code, host, guest } = await startGame(0);
  await call('POST', `/rooms/${code}/resign`, host);
  await call('POST', `/rooms/${code}/rematch`, host);
  await call('POST', `/rooms/${code}/rematch`, host); // asking twice logs once
  await call('POST', `/rooms/${code}/rematch`, guest);
  assert.deepEqual(
    logged(code)
      .slice(-2)
      .map((event) => [event.type, event.game]),
    [
      ['rematch_request', 1],
      ['rematch_start', 2],
    ],
  );
});

test('a game lost on time is logged even though nobody moved', async () => {
  const { code, host } = await startGame(3);
  now += 200_000;
  await call('GET', `/rooms/${code}`, host);
  await call('GET', `/rooms/${code}`, host); // a second poll must not log it twice
  const types = logged(code).map((event) => event.type);
  assert.deepEqual(types, ['create', 'join', 'start', 'timeout', 'finish']);
  const game = store.games.find((played) => played.code === code)!;
  assert.equal(game.reason, 'time');
  assert.equal(game.winner, 2);
  assert.equal(game.plies, 0);
});

test('joining is repeatable: the same browser key always gets the same seat', async () => {
  const { code } = (await call('POST', '/rooms', undefined, { first: 'me', minutes: 0 })).body;
  const key = 'a'.repeat(32);
  // the page asks twice (as React does in development) before either answer arrives
  const [a, b] = await Promise.all([
    call('POST', `/rooms/${code}/join`, key),
    call('POST', `/rooms/${code}/join`, key),
  ]);
  assert.deepEqual(a.body, { token: key, color: 2 });
  assert.deepEqual(b.body, { token: key, color: 2 });
  // and again later (a refresh, or a retry after a lost answer)
  assert.deepEqual((await call('POST', `/rooms/${code}/join`, key)).body, { token: key, color: 2 });
  // that key really holds the seat
  assert.equal((await call('GET', `/rooms/${code}`, key)).body.you, 2);
  // a different browser finds the room full
  assert.deepEqual((await call('POST', `/rooms/${code}/join`, 'b'.repeat(32))).body, { spectator: true });
  assert.equal((await call('GET', `/rooms/${code}`, 'b'.repeat(32))).body.you, null);
  // only one join was logged
  assert.equal(logged(code, 'join').length, 1);
});

test('a conflicted move is retried against the latest room and logged only once', async (t) => {
  const { code, host } = await startGame(0);
  const before = await store.get(code);
  assert.ok(before);
  const replace = store.replace.bind(store);
  // Another request wins the first write, incrementing the stored version.
  t.mock.method(
    store,
    'replace',
    async () => {
      await replace(before);
      return false;
    },
    { times: 1 },
  );
  const move = await call('POST', `/rooms/${code}/move`, host, { cell: point('H8') });
  assert.equal(move.status, 200);
  assert.equal(move.body.version, before.version + 2);
  assert.deepEqual(move.body.moves, [point('H8')]);
  assert.equal(logged(code, 'move').length, 1);
});

/** Somebody else's request gets in between the reading of a room and the first writing of it. */
function interrupt(t: TestContext, before: () => Promise<unknown>): void {
  const replace = store.replace.bind(store);
  const once = async (room: Parameters<typeof replace>[0]) => {
    await before();
    return replace(room);
  };
  t.mock.method(store, 'replace', once, { times: 1 });
}

test('a move that arrived in time is not late because a poll got in between', async (t) => {
  const { code, host, guest } = await startGame(3);
  now += 179_950;
  interrupt(t, async () => {
    now += 1;
    await call('GET', `/rooms/${code}`, guest); // changes when the guest was seen, and nothing in the game
    now += 59;
  });
  const move = await call('POST', `/rooms/${code}/move`, host, { cell: point('H8') });
  assert.equal(move.status, 200);
  assert.deepEqual([move.body.moves, move.body.clock], [[point('H8')], [50, 180_000]]);
  assert.equal(logged(code, 'move')[0].thinkMs, 179_950);
});

test('but once the game itself has changed, the clock is looked at again', async (t) => {
  const { code, host, guest } = await startGame(3);
  now += 179_950;
  interrupt(t, async () => {
    await call('POST', `/rooms/${code}/pause`, guest, { action: 'request', seconds: 5 });
    now += 60;
  });
  const move = await call('POST', `/rooms/${code}/move`, host, { cell: point('H8') });
  assert.equal(move.status, 409);
  assert.deepEqual([move.body.room.reason, move.body.room.winner, move.body.room.moves], ['time', 2, []]);
  assert.equal(logged(code, 'timeout').length, 1);
});

test('over HTTP too, an answer belongs to the request that was on screen', async () => {
  const { code, host, guest } = await startGame(5);
  const ask = (token: string, body: object) => call('POST', `/rooms/${code}/pause`, token, body);
  const { version } = (await ask(host, { action: 'request', seconds: 5 })).body;
  await ask(host, { action: 'cancel' });
  const newer = (await ask(host, { action: 'request', seconds: 60 })).body;
  const late = await ask(guest, { action: 'accept', version });
  assert.equal(late.status, 409);
  assert.deepEqual([late.body.room.pause.state, late.body.room.pause.seconds], ['asked', 60]);
  assert.equal((await ask(guest, { action: 'accept', version: newer.version })).body.pause.state, 'on');
  // nothing of this is told to the page
  assert.equal('since' in newer, false);
});

test('a malformed browser key is replaced by a server-made token', async () => {
  const { code } = (await call('POST', '/rooms', undefined, { first: 'me', minutes: 0 })).body;
  const reply = (await call('POST', `/rooms/${code}/join`, 'short')).body;
  assert.equal(reply.color, 2);
  assert.match(reply.token, /^[0-9a-f]{32}$/);
  assert.notEqual(reply.token, 'short');
});

test('either player can resign at any time, on their turn or not', async () => {
  for (const who of ['host', 'guest'] as const) {
    const { code, host, guest } = await startGame(0);
    // black (host) is to move; with one stone down it is white's turn
    if (who === 'guest') await call('POST', `/rooms/${code}/move`, host, { cell: point('H8') });
    const quitter = who === 'host' ? host : guest;
    // a pending undo request must not block resigning
    if (who === 'guest') await call('POST', `/rooms/${code}/undo`, host, { action: 'request' });
    const reply = await call('POST', `/rooms/${code}/resign`, quitter);
    assert.equal(reply.status, 200);
    assert.equal(reply.body.status, 'finished');
    assert.equal(reply.body.winner, who === 'host' ? 2 : 1);
  }
  // the player who is NOT to move can resign too
  const { code, host, guest } = await startGame(0);
  assert.equal((await call('POST', `/rooms/${code}/resign`, guest)).body.winner, 1);
  assert.equal((await call('GET', `/rooms/${code}`, host)).body.reason, 'resign');
});

test('time-out over HTTP: ask, agree, the board is frozen, then play resumes', async () => {
  const { code, host, guest } = await startGame(5);
  now += 4000;
  assert.equal((await call('POST', `/rooms/${code}/pause`, guest, { action: 'nap' })).status, 400);
  assert.equal((await call('POST', `/rooms/${code}/pause`, guest, { action: 'request', seconds: 500 })).status, 400);
  const asked = await call('POST', `/rooms/${code}/pause`, guest, { action: 'request', seconds: 15 });
  assert.deepEqual(asked.body.pause, { by: 2, seconds: 15, state: 'asked', msLeft: 5000 });
  now += 1000;
  // the host sees the request and can still play; here they agree instead
  assert.equal((await call('GET', `/rooms/${code}`, host)).body.pause.state, 'asked');
  const on = await call('POST', `/rooms/${code}/pause`, host, { action: 'accept' });
  assert.deepEqual(on.body.pause, { by: 2, seconds: 15, state: 'on', msLeft: 15_000 });
  assert.deepEqual(on.body.clock, [295_000, 300_000]);
  now += 10_000;
  assert.equal((await call('POST', `/rooms/${code}/move`, host, { cell: point('H8') })).status, 409);
  const mid = (await call('GET', `/rooms/${code}`)).body; // a spectator sees it too
  assert.deepEqual([mid.pause.state, mid.pause.msLeft, mid.clock[0]], ['on', 5000, 295_000]);
  now += 5000;
  assert.equal((await call('GET', `/rooms/${code}`, host)).body.pause, null);
  now += 2000;
  const moved = await call('POST', `/rooms/${code}/move`, host, { cell: point('H8') });
  assert.equal(moved.status, 200);
  assert.deepEqual(moved.body.clock, [293_000, 300_000]); // 5 s before + 2 s after; the 15 s in between cost nothing

  // a request nobody answers just goes away
  await call('POST', `/rooms/${code}/pause`, host, { action: 'request', seconds: 60 });
  now += 5000;
  assert.equal((await call('GET', `/rooms/${code}`, guest)).body.pause, null);
  assert.equal((await call('POST', `/rooms/${code}/pause`, guest, { action: 'accept' })).status, 409);
  // and a refusal clears it at once
  await call('POST', `/rooms/${code}/pause`, host, { action: 'request', seconds: 5 });
  assert.equal((await call('POST', `/rooms/${code}/pause`, guest, { action: 'decline' })).body.pause, null);

  const log = store.events.filter((event) => event.code === code && event.type.startsWith('pause_'));
  assert.deepEqual(
    log.map((event) => [event.type, event.color, event.seconds]),
    [
      ['pause_request', 2, 15],
      ['pause_accept', 1, 15],
      ['pause_request', 1, 60],
      ['pause_request', 1, 5],
      ['pause_decline', 2, 5],
    ],
  );
});

test('players are told how many spectators are watching', async () => {
  const { code, token: host } = (await call('POST', '/rooms', undefined, { first: 'me', minutes: 0 })).body;
  const guest = (await call('POST', `/rooms/${code}/join`)).body.token;
  assert.equal((await call('GET', `/rooms/${code}`, host)).body.spectators, 0);
  const s1 = '1'.repeat(32);
  const s2 = '2'.repeat(32);
  await call('GET', `/rooms/${code}`, s1);
  await call('GET', `/rooms/${code}`, s2);
  await call('GET', `/rooms/${code}`, s2); // the same spectator polling again is still one
  await call('GET', `/rooms/${code}`); // no key: not counted
  await call('GET', `/rooms/${code}`, 'not-a-key'); // malformed key: not counted
  assert.equal((await call('GET', `/rooms/${code}`, host)).body.spectators, 2);
  assert.equal((await call('GET', `/rooms/${code}`, guest)).body.spectators, 2);
  assert.equal((await call('GET', `/rooms/${code}`, s1)).body.you, null);
  // players are never counted as spectators
  now += 3000;
  await call('GET', `/rooms/${code}`, host);
  assert.equal((await call('GET', `/rooms/${code}`, guest)).body.spectators, 2);
  // one of them leaves: after a few seconds without polling they drop out
  now += 4000;
  await call('GET', `/rooms/${code}`, s1);
  assert.equal((await call('GET', `/rooms/${code}`, host)).body.spectators, 1);
  now += 10_000;
  assert.equal((await call('GET', `/rooms/${code}`, host)).body.spectators, 0);
});
