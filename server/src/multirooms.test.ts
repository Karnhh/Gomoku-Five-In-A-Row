// End-to-end over real HTTP: a 3–8 player room against the in-memory store.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLabel } from '@gomoku/shared/rules';
import { MAX_PLAYERS } from '@gomoku/shared/multi';
import { createApp } from './app.ts';
import { OFFLINE_SKIP_MS, TURN_GRACE_MS } from './multigame.ts';
import { MemoryStore } from './memoryStore.ts';
import { testApi } from './testApi.ts';

const store = new MemoryStore();
let now = 5_000_000;
const L = (s: string) => parseLabel(s)!;
const key = (i: number) =>
  String(i)
    .repeat(32)
    .slice(0, 32)
    .replace(/[^0-9a-f]/g, 'a');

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
  for (const body of [{}, { ready: true }, { ready: 1, game: 1 }, { ready: false, game: 0 }])
    assert.equal((await call('POST', path, token, body)).status, 400);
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
  assert.ok(!store.events.some((event) => event.code === code && event.type === 'start'));
});

test('whoever joins, leaves or looks at the same moment as everybody else gets an answer', async (t) => {
  // A database takes its time, so all of them read the room before the first one writes.
  const get = store.getMulti.bind(store);
  const wait = () => new Promise((done) => setTimeout(done, 5));
  t.mock.method(store, 'getMulti', async (code: string) => {
    const room = await get(code);
    await wait();
    return room;
  });
  const { code, token } = (await call('POST', '', undefined, { players: 8, minutes: 3 })).body;
  const keys = Array.from({ length: 7 }, (_, i) => key(i + 2));
  const joined = await Promise.all(keys.map((k) => call('POST', `/${code}/join`, k)));
  assert.deepEqual(joined.map((r) => r.body.seat).sort(), [2, 3, 4, 5, 6, 7, 8]);

  const all = [token, ...keys];
  for (const k of all) assert.equal((await confirm(code, k)).status, 200);
  now += 3 * 60_000 + 1; // the first clock runs out, and every page finds out by itself
  const looks = await Promise.all(all.map((k) => call('GET', `/${code}`, k)));
  assert.deepEqual(new Set(looks.map((r) => r.status)), new Set([200]));
  assert.deepEqual((await get(code))?.out, [1]);
  assert.equal(store.events.filter((e) => e.code === code && e.type === 'timeout').length, 1);

  const left = await Promise.all(keys.slice(0, 6).map((k) => call('POST', `/${code}/leave`, k)));
  assert.deepEqual(new Set(left.map((r) => r.status)), new Set([200]));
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
  const results = await Promise.all(tokens.map((token) => confirm(code, token)));
  for (const result of results) assert.equal(result.status, 200, result.body.error);
  assert.equal(results.filter((r) => r.body.status === 'playing').length, 1);
  assert.equal((await call('GET', `/${code}`, token)).body.status, 'playing');
  assert.equal(store.events.filter((e) => e.code === code && e.type === 'start').length, 1);
});

test('a 3-player game from creation to a five, with a spectator', async () => {
  const created = await call('POST', '', undefined, { players: 3 });
  assert.equal(created.status, 201);
  const { code, token: t1 } = created.body;
  assert.equal(created.body.seat, 1);

  const j2 = await call('POST', `/${code}/join`, key(2));
  assert.deepEqual(j2.body, { token: key(2), seat: 2 });
  // joining again with the same key gives the same seat back
  assert.deepEqual((await call('POST', `/${code}/join`, key(2))).body, { token: key(2), seat: 2 });
  assert.equal((await call('GET', `/${code}`, t1)).body.status, 'waiting');
  const j3 = await call('POST', `/${code}/join`, key(3));
  assert.equal(j3.body.seat, 3);
  assert.deepEqual((await call('POST', `/${code}/join`, key(4))).body, { spectator: true });

  let v = (await call('GET', `/${code}`, key(4))).body;
  assert.deepEqual([v.status, v.turn, v.you, v.ready], ['waiting', 0, null, []]);
  assert.equal((await confirm(code, key(4))).status, 403);
  assert.equal((await call('POST', `/${code}/move`, t1, { cell: L('H8') })).status, 409);
  assert.ok(!store.events.some((e) => e.code === code && e.type === 'start'));
  const tok = [t1, key(2), key(3)];
  for (const token of tok) await confirm(code, token);
  v = (await call('GET', `/${code}`, key(4))).body;
  assert.deepEqual([v.status, v.turn, v.you, v.players], ['playing', 1, null, 3]);
  assert.equal((await call('POST', `/${code}/move`, key(2), { cell: L('H8') })).status, 409); // not seat 2's turn

  const plan = [['A1', 'J4', 'H8'], ['B1', 'B6', 'K12'], ['C1', 'M9', 'C14'], ['D1', 'E13', 'N3'], ['E1']];
  for (const round of plan) {
    for (let s = 0; s < round.length; s++) {
      const r = await call('POST', `/${code}/move`, tok[s], {
        cell: L(round[s]),
        advice: { on: true, rank: 1, timeMs: 1000 },
      });
      assert.equal(r.status, 200, r.body.error);
      v = r.body;
    }
  }
  assert.deepEqual([v.status, v.winner, v.reason, v.winLine.length, v.you], ['finished', 1, 'five', 5, 1]);
  const game = store.games.find((g) => g.code === code);
  assert.ok(game?.roomId);
  assert.ok(store.events.filter((e) => e.code === code).every((e) => e.roomId === game.roomId));
  assert.deepEqual([game?.mode, game?.players, game?.winner, game?.by?.slice(0, 3)], ['multi', 3, 1, [1, 2, 3]]);
  const move = store.events.find((e) => e.code === code && e.type === 'move');
  assert.deepEqual([move?.mode, move?.players, move?.color, move?.advice?.rank], ['multi', 3, 1, 1]);

  // The old endpoint can confirm for one seat only, even if a client repeats its request.
  await call('POST', `/${code}/new-game`, key(3));
  v = (await call('POST', `/${code}/new-game`, key(3))).body;
  assert.deepEqual([v.status, v.game, v.ready, v.moves.length], ['finished', 1, [3], game.plies]);
  assert.equal((await confirm(code, t1)).status, 409);
  await confirm(code, t1, 2);
  assert.deepEqual((await confirm(code, key(3), 2, false)).body.ready, [1]);
  v = (await confirm(code, key(2), 2)).body;
  assert.deepEqual([v.status, v.ready, v.moves.length], ['finished', [1, 2], game.plies]);
  assert.ok(!store.events.some((e) => e.code === code && e.type === 'new_game'));
  v = (await confirm(code, key(3), 2)).body;
  assert.deepEqual([v.status, v.game, v.turn, v.moves.length], ['playing', 2, 2, 0]);
  assert.equal(store.events.filter((e) => e.code === code && e.type === 'new_game').length, 1);
  assert.equal(store.events.filter((e) => e.code === code && e.type === 'finish').length, 1);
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
  let v = (await call('POST', `/${code}/start`, t1)).body;
  assert.deepEqual([v.status, v.players, v.turn], ['playing', 4, 1]);

  v = (await call('POST', `/${code}/move`, t1, { cell: L('H8') })).body;
  assert.equal(v.turn, 2);
  v = (await call('POST', `/${code}/leave`, key(5))).body; // seat 2 leaves on its own turn
  assert.deepEqual([v.out, v.turn], [[2], 3]);

  // seat 3 goes quiet for 30 s while seats 1 and 4 keep polling: its turn passes to 4
  now += OFFLINE_SKIP_MS + 1000;
  await call('GET', `/${code}`, key(7));
  v = (await call('GET', `/${code}`, t1)).body;
  assert.equal(v.turn, 4);
  assert.equal(v.skipped, 1);
  assert.ok(store.events.some((e) => e.code === code && e.type === 'skip' && e.color === 3));
});

test('a player who moves without polling is not skipped as offline', async () => {
  const { code, token: t1 } = (await call('POST', '', undefined, { players: 3 })).body;
  await call('POST', `/${code}/join`, key(8));
  await call('POST', `/${code}/join`, key(9));
  for (const token of [t1, key(8), key(9)]) await confirm(code, token);
  now += OFFLINE_SKIP_MS + 1000; // nobody has polled for a long time
  let v = (await call('POST', `/${code}/move`, t1, { cell: L('H8') })).body;
  assert.equal(v.turn, 2);
  v = (await call('POST', `/${code}/move`, key(8), { cell: L('H9') })).body;
  assert.equal(v.turn, 3);
  // seat 3 has not polled or acted for 30 s; once its turn has waited the grace, seat 1's next poll passes it on
  now += TURN_GRACE_MS;
  v = (await call('GET', `/${code}`, t1)).body;
  assert.equal(v.turn, 1);
  // seat 1 moves at once without polling again; it must not be skipped
  v = (await call('POST', `/${code}/move`, t1, { cell: L('H10') })).body;
  assert.equal(v.moves.length, 3);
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
  await call('POST', path + '/join', key(2));
  await call('POST', path + '/join', key(3));
  await confirm(code, token);
  await confirm(code, key(2));
  now += 200_000;
  const fullClock = [0, 180_000, 180_000, 180_000];
  assert.deepEqual((await call('GET', path, token)).body.clock, fullClock);
  assert.deepEqual((await confirm(code, key(3))).body.clock, fullClock);
  now += 10_000;
  assert.deepEqual(
    (await call('POST', path + '/move', token, { cell: L('H8') })).body.clock,
    [0, 170_000, 180_000, 180_000],
  );
  now += 180_000;
  const late = await call('POST', path + '/move', key(2), { cell: L('H9') });
  assert.equal(late.status, 409);
  assert.deepEqual([late.body.room.turn, late.body.room.out, late.body.room.moves], [3, [2], [L('H8')]]);
  now += 180_000;
  const finished = (await call('GET', path, token)).body;
  assert.deepEqual(
    [finished.status, finished.reason, finished.winner, finished.clock],
    ['finished', 'time', 1, [0, 170_000, 0, 0]],
  );
  assert.equal(store.events.filter((e) => e.code === code && e.type === 'timeout').length, 2);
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
  assert.ok(!store.events.some((e) => e.code === code && e.type === 'skip'));
});
