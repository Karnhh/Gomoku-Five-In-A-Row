// Tests for the defenses of the server and how the routes use them: hashed seat
// tokens, rate limits, room-code checks, security headers and the spectator cap.
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isRoomCode } from '@gomoku/shared/room';
import { createApp } from './app.ts';
import { MAX_WATCHERS, spectatorPoll } from './presence.ts';
import { newCode } from './roomCodes.ts';
import { RATE_RULES, RateLimiter, clientNetwork } from './rateLimits.ts';
import { shutOut } from './security.ts';
import { hashToken, sameSecret, tokenMatches } from './tokens.ts';
import { MemoryStore } from './memoryStore.ts';
import { testApi } from './testApi.ts';

const store = new MemoryStore();
let now = 7_000_000;
const hex = (i: number) => i.toString(16).padStart(32, '0');

const { url, call, send } = testApi(() => createApp(store, () => now));

// ---------- tokens ----------

test('seat tokens are stored as hashes and compared in constant time', async () => {
  const { code, token } = (await call('POST', '/rooms', undefined, { first: 'me' })).body;
  const room = await store.get(code);
  assert.ok(room);
  assert.equal(room.tokens[1], hashToken(token));
  assert.notEqual(room.tokens[1], token);
  assert.equal(JSON.stringify(room).includes(token), false);
  // the token still opens the seat
  assert.equal((await call('GET', `/rooms/${code}`, token)).body.you, 1);
  // and a 3–8 player room the same way
  const multi = (await call('POST', '/multi', undefined, { players: 3 })).body;
  const stored = await store.getMulti(multi.code);
  assert.equal(stored?.tokens[1], hashToken(multi.token));
  assert.equal((await call('GET', `/multi/${multi.code}`, multi.token)).body.you, 1);
});

test('token comparison: hashes, rooms stored before hashing, and near misses', () => {
  const t = hex(42);
  assert.equal(tokenMatches(hashToken(t), t), true);
  assert.equal(tokenMatches(t, t), true); // a room created before tokens were hashed
  assert.equal(tokenMatches(hashToken(t), hex(43)), false);
  assert.equal(tokenMatches(hashToken(t), hashToken(t)), false); // the stored hash is not itself a key
  assert.equal(tokenMatches('', t), false);
  assert.equal(tokenMatches(hashToken(t), undefined), false);
  assert.equal(sameSecret('abc', 'abd'), false);
  assert.equal(sameSecret('abc', 'abcd'), false);
});

test('room codes come from the safe alphabet and are checked before any lookup', async () => {
  for (let i = 0; i < 200; i++) assert.ok(isRoomCode(newCode(i % 2 ? 'two' : 'multi')));
  for (const bad of ['ABC', 'ABCDEF', 'ABCD0', 'ABCDI', 'AB$CD', '%24where']) assert.equal(isRoomCode(bad), false, bad);
  // a malformed code is a 404 without touching the database
  const reply = await call('GET', `/rooms/${encodeURIComponent('{"$gt":""}')}`);
  assert.equal(reply.status, 404);
  assert.equal(reply.body.code, 'ROOM_NOT_FOUND');
  assert.equal((await call('POST', '/multi/ab$cd/join', hex(1))).status, 404);
});

// ---------- headers ----------

test('every API answer carries security headers and does not name the framework', async () => {
  const reply = await call('GET', '/health');
  assert.equal(reply.headers.get('x-powered-by'), null);
  assert.equal(reply.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(reply.headers.get('x-frame-options'), 'DENY');
  assert.equal(reply.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(reply.headers.get('cache-control'), 'no-store');
  assert.match(reply.headers.get('content-security-policy') ?? '', /default-src 'none'; frame-ancestors 'none'/);
  // errors too
  const missing = await call('GET', '/rooms/ZZZZZ');
  assert.equal(missing.headers.get('x-content-type-options'), 'nosniff');
});

test('browsers may only call the API from allowed origins', async () => {
  const allowed = await fetch(url('/health'), { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const other = await fetch(url('/health'), { headers: { Origin: 'https://evil.example' } });
  assert.equal(other.headers.get('access-control-allow-origin'), null);
});

// ---------- rate limits ----------

test('guessing room codes is cut off, and the limit resets after its window', async () => {
  now += RATE_RULES.miss.windowMs; // a fresh window
  let first429 = -1;
  for (let i = 0; i < RATE_RULES.miss.max + 5; i++) {
    const reply = await call('GET', `/rooms/ZZZZ${'ABCDEFGHJK'[i % 10]}`);
    if (reply.status === 429 && first429 < 0) {
      first429 = i;
      assert.ok(Number(reply.headers.get('retry-after')) >= 1);
    }
  }
  assert.equal(first429, RATE_RULES.miss.max);
  // while blocked, even a real room is refused before the lookup
  const real = (await call('POST', '/rooms', undefined, {})).body.code;
  assert.equal((await call('GET', `/rooms/${real}`)).status, 429);
  now += RATE_RULES.miss.windowMs;
  assert.equal((await call('GET', `/rooms/${real}`)).status, 200);
});

test('creating rooms is limited per client', async () => {
  now += RATE_RULES.create.windowMs;
  const codes: number[] = [];
  for (let i = 0; i < RATE_RULES.create.max + 2; i++) {
    const kind = i % 2 ? '/multi' : '/rooms';
    codes.push((await call('POST', kind, undefined, i % 2 ? { players: 3 } : {})).status);
  }
  assert.equal(codes.filter((status) => status === 201).length, RATE_RULES.create.max);
  assert.deepEqual(codes.slice(-2), [429, 429]);
  now += RATE_RULES.create.windowMs;
});

test('reading pictures is limited per client, before the body is read', async () => {
  now += RATE_RULES.vision.windowMs;
  const statuses: number[] = [];
  for (let i = 0; i < RATE_RULES.vision.max + 1; i++) {
    const reply = await send('/vision/read', '{}');
    statuses.push(reply.status);
  }
  assert.equal(statuses.at(-1), 429);
  assert.equal(statuses.filter((status) => status === 429).length, 1);
});

test('the limiter counts each rule and client separately and stays bounded', () => {
  let t = 0;
  const limiter = new RateLimiter(() => t);
  const rule = { name: 'x', windowMs: 1000, max: 2 };
  assert.equal(limiter.take(rule, 'a'), 0);
  assert.equal(limiter.take(rule, 'a'), 0);
  assert.ok(limiter.take(rule, 'a') > 0);
  assert.equal(limiter.take(rule, 'b'), 0);
  assert.equal(limiter.take({ ...rule, name: 'y' }, 'a'), 0);
  t = 1000;
  assert.equal(limiter.take(rule, 'a'), 0);
  // many clients: old windows are swept away
  for (let i = 0; i < 25_000; i++) limiter.take(rule, `c${i}`);
  t += 11 * 60_000;
  limiter.take(rule, 'late');
  const kept = (limiter as unknown as { hits: Map<string, unknown> }).hits;
  assert.deepEqual([...kept.keys()], ['x:late']);
});

test('a client is its IPv4 address, or its IPv6 network', () => {
  assert.equal(clientNetwork('203.0.113.7'), '203.0.113.7');
  assert.equal(clientNetwork('::ffff:203.0.113.7'), '203.0.113.7');
  assert.equal(clientNetwork('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2');
  assert.equal(clientNetwork('2001:0DB8:1:2::9'), '2001:db8:1:2');
  assert.notEqual(clientNetwork('2001:db8:1:3::9'), clientNetwork('2001:db8:1:2::9'));
  assert.equal(clientNetwork('2001:db8::1'), '2001:db8:0:0');
  assert.equal(clientNetwork('::1'), '0:0:0:0');
  assert.equal(clientNetwork('fe80::1%en0'), 'fe80:0:0:0');
  assert.equal(clientNetwork('unknown'), 'unknown');
});

// ---------- malformed requests ----------

test('a malformed request is the client’s mistake, not a server error', async () => {
  const post = (headers: Record<string, string>, body: string) => send('/rooms', body, headers);
  assert.equal((await call('GET', '/rooms/%E0%A4%A')).status, 400);
  assert.equal((await post({}, '{')).status, 400);
  assert.equal((await post({ 'Content-Type': 'application/json; charset=nonsense' }, '{}')).status, 415);
  assert.equal((await post({ 'Content-Encoding': 'nonsense' }, '{}')).status, 415);
  assert.equal((await post({ 'Content-Encoding': 'gzip' }, 'not gzip')).status, 400);
  const unknown = await call('GET', '/<script>');
  assert.deepEqual([unknown.status, unknown.body], [404, { error: 'not found' }]);
});

// ---------- spectators ----------

test('spectators are stored under a hash of their key, and their number is capped', () => {
  const first = spectatorPoll(undefined, hex(1), 1000);
  assert.ok(first);
  assert.equal(first.id, hashToken(hex(1)));
  assert.equal(Object.keys(first.next).includes(hex(1)), false);
  // a full list takes no one new, but whoever is already on it stays counted
  const full: Record<string, number> = {};
  for (let i = 0; i < MAX_WATCHERS; i++) full[hashToken(hex(1000 + i))] = 1000;
  assert.equal(spectatorPoll(full, hex(5), 4000), null);
  assert.ok(spectatorPoll(full, hex(1000), 4000));
  // after a minute away they are dropped, which makes room again
  const later = spectatorPoll(full, hex(5), 1000 + 61_000);
  assert.ok(later);
  assert.equal(later.stale.length, MAX_WATCHERS);
  assert.deepEqual(Object.keys(later.next), [hashToken(hex(5))]);
});

test('a flood of spectator keys cannot grow a room without bound', async () => {
  now += RATE_RULES.create.windowMs;
  const { code, token } = (await call('POST', '/rooms', undefined, {})).body;
  await call('POST', `/rooms/${code}/join`, hex(2));
  for (let i = 0; i < MAX_WATCHERS + 30; i++) await call('GET', `/rooms/${code}`, hex(5000 + i));
  const room = await store.get(code);
  assert.equal(Object.keys(room?.watchers ?? {}).length, MAX_WATCHERS);
  assert.equal((await call('GET', `/rooms/${code}`, token)).body.spectators, MAX_WATCHERS);
});

// ---------- what is stored ----------

test('the database never holds a seat key, and the log holds neither keys nor their hashes', async () => {
  now += RATE_RULES.create.windowMs;
  const keys: string[] = [];
  // a two-player game with a spectator, played to the end
  const two = (await call('POST', '/rooms', undefined, { first: 'me' })).body;
  keys.push(two.token, hex(901), hex(902));
  await call('POST', `/rooms/${two.code}/join`, hex(901));
  for (const key of [two.token, hex(901)]) {
    assert.equal((await call('POST', `/rooms/${two.code}/ready`, key, { ready: true, game: 1 })).status, 200);
  }
  await call('GET', `/rooms/${two.code}`, hex(902));
  for (const [i, cell] of [112, 0, 113, 1, 114, 2, 115, 3, 116].entries()) {
    await call('POST', `/rooms/${two.code}/move`, i % 2 ? hex(901) : two.token, {
      cell,
      advice: { on: true, rank: 1 },
    });
  }
  // a three-player game with a spectator
  const three = (await call('POST', '/multi', undefined, { players: 3 })).body;
  keys.push(three.token, hex(911), hex(912), hex(913));
  await call('POST', `/multi/${three.code}/join`, hex(911));
  await call('POST', `/multi/${three.code}/join`, hex(912));
  for (const key of [three.token, hex(911), hex(912)]) {
    assert.equal((await call('POST', `/multi/${three.code}/ready`, key, { ready: true, game: 1 })).status, 200);
  }
  await call('GET', `/multi/${three.code}`, hex(913));
  await call('POST', `/multi/${three.code}/move`, three.token, { cell: 112 });
  await call('POST', `/multi/${three.code}/leave`, hex(911));
  const log = JSON.stringify([store.events, store.games]);
  const rooms = JSON.stringify([await store.get(two.code), await store.getMulti(three.code)]);
  assert.ok(store.events.length > 10 && store.games.length >= 1);
  for (const k of keys) {
    assert.equal(log.includes(k), false, 'a key in the log');
    assert.equal(log.includes(hashToken(k)), false, 'a key hash in the log');
    assert.equal(rooms.includes(k), false, 'a key stored as it is');
  }
  // the rooms hold the hashes, which is all they need to recognise a seat
  assert.ok(rooms.includes(hashToken(two.token)) && rooms.includes(hashToken(hex(902))));
});

// ---------- where the site is open ----------

/** The server believes that it runs on Vercel until the test ends. */
function onVercel(t: TestContext): void {
  const { VERCEL: before } = process.env;
  t.after(() => {
    delete process.env.VERCEL;
    if (before !== undefined) process.env.VERCEL = before;
  });
  process.env.VERCEL = '1';
}

test('the site and its API are open in the same country', async (t) => {
  const from = (country?: string) =>
    ({ header: (name: string) => (name === 'x-vercel-ip-country' ? country : undefined) }) as never;
  const vercel = { VERCEL: '1' };
  assert.equal(shutOut(from('VN'), {}), false); // elsewhere anyone could send this header
  for (const unknown of ['', 'ZZ', undefined]) assert.equal(shutOut(from(unknown), vercel), true);

  const settings = JSON.parse(readFileSync(new URL('../../client/vercel.json', import.meta.url), 'utf8')) as {
    redirects: { missing: { key: string; value: string }[]; permanent: boolean }[];
  };
  const [rule, ...others] = settings.redirects;
  assert.deepEqual(others, []);
  const [header, ...more] = rule.missing;
  assert.deepEqual(more, []);
  assert.equal(header.key, 'x-vercel-ip-country');
  const open = Array.from({ length: 26 * 26 }, (_, i) =>
    String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26)),
  ).filter((country) => !shutOut(from(country), vercel));
  assert.deepEqual(open, [header.value]);
  assert.equal(rule.permanent, false); // a browser may not remember it: the visitor travels, or the site opens

  onVercel(t);
  const ask = (country: string) =>
    send('/rooms', JSON.stringify({ first: 'me', minutes: 5 }), { 'x-vercel-ip-country': country });
  assert.equal((await ask('VN')).status, 451);
  assert.equal((await ask('TH')).status, 201);
});
