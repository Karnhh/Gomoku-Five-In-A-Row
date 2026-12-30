// End-to-end over real HTTP: a 3–8 player room against the in-memory store.
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { point } from '@gomoku/shared/testPoint';
import { MAX_PLAYERS } from '@gomoku/shared/multi';
import { createApp } from './app.ts';
import { OFFLINE_SKIP_MS, TURN_GRACE_MS } from './multigame.ts';
import { MemoryStore } from './memoryStore.ts';
import { loggedIn, testApi } from './testApi.ts';

const store = new MemoryStore();
const logged = loggedIn(store);
let now = 5_000_000;
/** The key of a visitor's browser. */
const key = (visitor: number) => String(visitor).repeat(32);

const { url, call } = testApi(() => createApp(store, () => now), '/api/multi');

const confirm = (code: string, token: string, game = 1, ready = true) =>
  call('POST', `/${code}/ready`, token, { ready, game });

test('players must be 3 to 8', async () => {
  assert.equal((await call('POST', '', undefined, { players: 2 })).status, 400);
  assert.equal((await call('POST', '', undefined, { players: 9 })).status, 400);
});

test('readiness is per seat, cancellable, and scoped to the requested game', async () => {
  const { code, token } = (await call('POST', '', undefined, { players: 3 })).body;
  const path = `/${code}/ready`;
  for (const body of [{}, { ready: true }, { ready: 1, game: 1 }, { ready: false, game: 0 }]) {
    assert.equal((await call('POST', path, token, body)).status, 400);
  }
  assert.equal((await confirm(code, token, 2)).status, 409);
  assert.equal((await call('POST', `/${code}/new-game`, token)).status, 409);
  const first = (await confirm(code, token)).body;
  assert.deepEqual(first.ready, [1]);
  assert.equal((await confirm(code, token)).body.version, first.version);
  assert.deepEqual((await confirm(code, token, 1, false)).body.ready, []);
  assert.equal((await confirm(code, key(4))).status, 403);
});

test('repeated write conflicts stop at the retry limit without starting the game', async (t) => {
  const { code, token } = (await call('POST', '', undefined, { players: 3 })).body;
  for (const seat of [2, 3]) {
    await call('POST', `/${code}/join`, key(seat));
    await confirm(code, key(seat));
  }
  const replace = t.mock.method(store, 'replace', async () => false);
  const reply = await confirm(code, token);
  assert.equal(reply.status, 409);
  assert.deepEqual(reply.body, { error: 'conflict, try again' });
  assert.equal(replace.mock.callCount(), MAX_PLAYERS);
  assert.deepEqual((await store.getMulti(code))?.ready, [2, 3]);
  assert.ok(!logged(code, 'start').length);
});

test('whoever joins, leaves or looks at the same moment as everybody else gets an answer', async (t) => {
  // A database takes its time, so all of them read the room before the first one writes.
  const get = store.getMulti.bind(store);
  t.mock.method(store, 'getMulti', async (code: string) => {
    const room = await get(code);
    await sleep(5);
    return room;
  });
  const { code, token } = (await call('POST', '', undefined, { players: 8, minutes: 3 })).body;
  const keys = Array.from({ length: 7 }, (_, i) => key(i + 2));
  const joined = await Promise.all(keys.map((k) => call('POST', `/${code}/join`, k)));
  assert.deepEqual(joined.map((reply) => reply.body.seat).sort(), [2, 3, 4, 5, 6, 7, 8]);

  const all = [token, ...keys];
  for (const k of all) assert.equal((await confirm(code, k)).status, 200);
  now += 3 * 60_000 + 1; // the first clock runs out, and every page finds out by itself
  const looks = await Promise.all(all.map((k) => call('GET', `/${code}`, k)));
  assert.deepEqual(new Set(looks.map((reply) => reply.status)), new Set([200]));
  assert.deepEqual((await get(code))?.out, [1]);
  assert.equal(logged(code, 'timeout').length, 1);

  const left = await Promise.all(keys.slice(0, 6).map((k) => call('POST', `/${code}/leave`, k)));
  assert.deepEqual(new Set(left.map((reply) => reply.status)), new Set([200]));
  const room = await get(code);
  assert.equal(room?.status, 'finished');
  assert.equal(room?.winner, joined[6].body.seat); // whoever stayed, in the seat they happened to get
});

test('eight players can confirm concurrently with exactly one start', async () => {
  const { code, token } = (await call('POST', '', undefined, { players: 8 })).body;
  const tokens = [token];
  for (let seat = 2; seat <= 8; seat++) {
    const joined = await call('POST', `/${code}/join`, key(seat));
    tokens.push(joined.body.token);
  }
  const results = await Promise.all(tokens.map((player) => confirm(code, player)));
  for (const result of results) assert.equal(result.status, 200, result.body.error);
  assert.equal(results.filter((reply) => reply.body.status === 'playing').length, 1);
  assert.equal((await call('GET', `/${code}`, token)).body.status, 'playing');
  assert.equal(logged(code, 'start').length, 1);
});

test('three seats are taken one by one, everyone else watches, and play waits for all three', async () => {
  const created = await call('POST', '', undefined, { players: 3 });
  assert.equal(created.status, 201);
  const { code, token: host } = created.body;
  assert.equal(created.body.seat, 1);

  assert.deepEqual((await call('POST', `/${code}/join`, key(2))).body, { token: key(2), seat: 2 });
  // joining again with the same key gives the same seat back
  assert.deepEqual((await call('POST', `/${code}/join`, key(2))).body, { token: key(2), seat: 2 });
  assert.equal((await call('GET', `/${code}`, host)).body.status, 'waiting');
  assert.equal((await call('POST', `/${code}/join`, key(3))).body.seat, 3);
  assert.deepEqual((await call('POST', `/${code}/join`, key(4))).body, { spectator: true });

  const waiting = (await call('GET', `/${code}`, key(4))).body;
  assert.deepEqual([waiting.status, waiting.turn, waiting.you, waiting.ready], ['waiting', 0, null, []]);
  assert.equal((await confirm(code, key(4))).status, 403);
  assert.equal((await call('POST', `/${code}/move`, host, { cell: point('H8') })).status, 409);
  assert.ok(!logged(code, 'start').length);
  for (const token of [host, key(2), key(3)]) await confirm(code, token);
  const playing = (await call('GET', `/${code}`, key(4))).body;
  assert.deepEqual([playing.status, playing.turn, playing.you, playing.players], ['playing', 1, null, 3]);
  // not the turn of seat 2
  assert.equal((await call('POST', `/${code}/move`, key(2), { cell: point('H8') })).status, 409);
});

/** Three players, all ready. */
async function startGame() {
  const { code, token } = (await call('POST', '', undefined, { players: 3 })).body;
  const tokens: string[] = [token, key(2), key(3)];
  for (const guest of tokens.slice(1)) await call('POST', `/${code}/join`, guest);
  for (const player of tokens) await confirm(code, player);
  return { code, tokens };
}

/** Plays until the first player has five in a row, and returns the last answer. */
async function playToFive({ code, tokens }: Awaited<ReturnType<typeof startGame>>) {
  const rounds = [['A1', 'J4', 'H8'], ['B1', 'B6', 'K12'], ['C1', 'M9', 'C14'], ['D1', 'E13', 'N3'], ['E1']];
  const advice = { on: true, rank: 1, timeMs: 1000 };
  let room;
  for (const [i, label] of rounds.flat().entries()) {
    const reply = await call('POST', `/${code}/move`, tokens[i % 3], { cell: point(label), advice });
    assert.equal(reply.status, 200, reply.body.error);
    room = reply.body;
  }
  return room;
}

test('a game of three ends with a five, and is kept with the moves of every seat', async () => {
  const game = await startGame();
  const { code } = game;
  const won = await playToFive(game);
  assert.deepEqual([won.status, won.winner, won.reason, won.winLine.length, won.you], ['finished', 1, 'five', 5, 1]);
  const kept = store.games.find((played) => played.code === code);
  assert.ok(kept?.roomId);
  assert.ok(logged(code).every((event) => event.roomId === kept.roomId));
  assert.deepEqual([kept.mode, kept.players, kept.winner, kept.by?.slice(0, 3)], ['multi', 3, 1, [1, 2, 3]]);
  const [move] = logged(code, 'move');
  assert.deepEqual([move.mode, move.players, move.color, move.advice?.rank], ['multi', 3, 1, 1]);
});

test('another game of three starts once every seat has confirmed it', async () => {
  const game = await startGame();
  const { code, tokens } = game;
  const { length: plies } = (await playToFive(game)).moves;
  const [first, second, third] = tokens;
  // The old endpoint can confirm for one seat only, even if a client repeats its request.
  await call('POST', `/${code}/new-game`, third);
  const asked = (await call('POST', `/${code}/new-game`, third)).body;
  assert.deepEqual([asked.status, asked.game, asked.ready, asked.moves.length], ['finished', 1, [3], plies]);
  assert.equal((await confirm(code, first)).status, 409);
  await confirm(code, first, 2);
  assert.deepEqual((await confirm(code, third, 2, false)).body.ready, [1]);
  const nearly = (await confirm(code, second, 2)).body;
  assert.deepEqual([nearly.status, nearly.ready, nearly.moves.length], ['finished', [1, 2], plies]);
  assert.ok(!logged(code, 'new_game').length);
  const next = (await confirm(code, third, 2)).body;
  assert.deepEqual([next.status, next.game, next.turn, next.moves.length], ['playing', 2, 2, 0]);
  assert.equal(logged(code, 'new_game').length, 1);
  assert.equal(logged(code, 'finish').length, 1);
});

test('the creator can start early; leaving and offline players are skipped', async () => {
  const { code, token: t1 } = (await call('POST', '', undefined, { players: 6 })).body;
  await call('POST', `/${code}/join`, key(5));
  assert.equal((await call('POST', `/${code}/start`, t1)).status, 409); // only 2 players
  await call('POST', `/${code}/join`, key(6));
  await call('POST', `/${code}/join`, key(7));
  assert.equal((await call('POST', `/${code}/start`, key(5))).status, 403); // not the creator
  for (const token of [t1, key(5), key(6)]) await confirm(code, token);
  assert.equal((await call('POST', `/${code}/start`, t1)).status, 409);
  await confirm(code, key(7));
  let seen = (await call('POST', `/${code}/start`, t1)).body;
  assert.deepEqual([seen.status, seen.players, seen.turn], ['playing', 4, 1]);

  seen = (await call('POST', `/${code}/move`, t1, { cell: point('H8') })).body;
  assert.equal(seen.turn, 2);
  seen = (await call('POST', `/${code}/leave`, key(5))).body; // seat 2 leaves on its own turn
  assert.deepEqual([seen.out, seen.turn], [[2], 3]);

  // seat 3 goes quiet for 30 s while seats 1 and 4 keep polling: its turn passes to 4
  now += OFFLINE_SKIP_MS + 1000;
  await call('GET', `/${code}`, key(7));
  seen = (await call('GET', `/${code}`, t1)).body;
  assert.equal(seen.turn, 4);
  assert.equal(seen.skipped, 1);
  assert.ok(store.events.some((event) => event.code === code && event.type === 'skip' && event.color === 3));
});

test('a player who moves without polling is not skipped as offline', async () => {
  const { code, token: t1 } = (await call('POST', '', undefined, { players: 3 })).body;
  await call('POST', `/${code}/join`, key(8));
  await call('POST', `/${code}/join`, key(9));
  for (const token of [t1, key(8), key(9)]) await confirm(code, token);
  now += OFFLINE_SKIP_MS + 1000; // nobody has polled for a long time
  let seen = (await call('POST', `/${code}/move`, t1, { cell: point('H8') })).body;
  assert.equal(seen.turn, 2);
  seen = (await call('POST', `/${code}/move`, key(8), { cell: point('H9') })).body;
  assert.equal(seen.turn, 3);
  // seat 3 has not polled or acted for 30 s; once its turn has waited the grace, seat 1's next poll passes it on
  now += TURN_GRACE_MS;
  seen = (await call('GET', `/${code}`, t1)).body;
  assert.equal(seen.turn, 1);
  // seat 1 moves at once without polling again; it must not be skipped
  seen = (await call('POST', `/${code}/move`, t1, { cell: point('H10') })).body;
  assert.equal(seen.moves.length, 3);
});

test('the two-player and the 3–8 player rooms never share a code', async () => {
  const { code } = (await call('POST', '', undefined, { players: 3 })).body;
  const twoPlayer = await fetch(url(`/${code}`).replace('/multi', '/rooms'));
  assert.equal(twoPlayer.status, 404);
});

test('timed rooms start on readiness, eliminate expired seats, and reset in a rematch', async () => {
  assert.equal((await call('POST', '', undefined, { players: 3, minutes: 1 })).status, 400);
  const { code, token } = (await call('POST', '', undefined, { players: 3, minutes: 3 })).body;
  const path = `/${code}`;
  await call('POST', `${path}/join`, key(2));
  await call('POST', `${path}/join`, key(3));
  await confirm(code, token);
  await confirm(code, key(2));
  now += 200_000;
  const fullClock = [0, 180_000, 180_000, 180_000];
  assert.deepEqual((await call('GET', path, token)).body.clock, fullClock);
  assert.deepEqual((await confirm(code, key(3))).body.clock, fullClock);
  now += 10_000;
  assert.deepEqual(
    (await call('POST', `${path}/move`, token, { cell: point('H8') })).body.clock,
    [0, 170_000, 180_000, 180_000],
  );
  now += 180_000;
  const late = await call('POST', `${path}/move`, key(2), { cell: point('H9') });
  assert.equal(late.status, 409);
  assert.deepEqual([late.body.room.turn, late.body.room.out, late.body.room.moves], [3, [2], [point('H8')]]);
  now += 180_000;
  const finished = (await call('GET', path, token)).body;
  assert.deepEqual(
    [finished.status, finished.reason, finished.winner, finished.clock],
    ['finished', 'time', 1, [0, 170_000, 0, 0]],
  );
  assert.equal(logged(code, 'timeout').length, 2);
  await confirm(code, token, 2);
  await confirm(code, key(2), 2);
  const restarted = (await confirm(code, key(3), 2)).body;
  assert.deepEqual([restarted.turn, restarted.clock, restarted.out], [2, fullClock, []]);
});

test('a player returning while a skip is being saved keeps the turn', async (t) => {
  const { code, token } = (await call('POST', '', undefined, { players: 3 })).body;
  await call('POST', `/${code}/join`, key(2));
  await call('POST', `/${code}/join`, key(3));
  for (const player of [token, key(2), key(3)]) await confirm(code, player);
  now += OFFLINE_SKIP_MS + 1;

  const replace = store.replace.bind(store);
  // A poll from seat 2 finds seat 1 offline. Seat 1 polls before the skip is committed.
  t.mock.method(
    store,
    'replace',
    async (next: Parameters<typeof replace>[0]) => {
      const latest = await store.getMulti(code);
      assert.ok(latest);
      assert.ok(await store.touch(latest, { seat: 1, now }));
      return replace(next);
    },
    { times: 1 },
  );
  const response = await call('GET', `/${code}`, key(2));
  assert.equal(response.status, 200);
  assert.equal(response.body.turn, 1);
  assert.equal(response.body.skipped, 0);
  assert.equal((await store.getMulti(code))?.seen[1], now);
  assert.ok(!logged(code, 'skip').length);
});
