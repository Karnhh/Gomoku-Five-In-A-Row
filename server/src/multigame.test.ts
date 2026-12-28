// Unit tests for the 3–8 player room logic in multigame.ts (pure functions, fake clock).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLabel } from '@gomoku/shared/rules';
import {
  OFFLINE_SKIP_MS,
  TURN_GRACE_MS,
  boardOf,
  createMultiRoom,
  joinMulti,
  leaveMulti,
  moveMulti,
  multiView,
  newGameMulti,
  seatOf,
  setMultiReady,
  skipOffline,
  startMulti,
} from './multigame.ts';
import type { MultiResult, MultiRoom } from './multigame.ts';

const L = (s: string) => parseLabel(s)!;
const T0 = 1_000_000;
/** Who acts, and when. */
const at = (seat: number, now: number) => ({ seat, now });
const ok = (r: MultiResult): MultiRoom => {
  assert.ok(r.ok, r.ok ? '' : r.error);
  return (r as { room: MultiRoom }).room;
};
const err = (r: MultiResult): string => {
  assert.ok(!r.ok);
  return (r as { error: string }).error;
};

/** A room of n seats, all taken (tokens t1…tn), game started at T0. */
function full(n: number): MultiRoom {
  let room = createMultiRoom({ code: 'ABCDE', hostToken: 't1', players: n }, T0);
  for (let s = 2; s <= n; s++) room = ok(joinMulti(room, `t${s}`, T0));
  for (let s = 1; s <= n; s++) room = ok(setMultiReady(room, at(s, T0), { ready: true, game: 1 }));
  return room;
}

test('joining reserves a seat; only the last confirmation starts a full room', () => {
  let room = createMultiRoom({ code: 'ABCDE', hostToken: 't1', players: 4 }, T0);
  delete room.ready; // waiting room created before readiness was introduced
  assert.deepEqual(multiView(room, null, T0).ready, []);
  assert.match(err(setMultiReady(room, at(2, T0), { ready: true, game: 1 })), /not a player/);
  room = ok(setMultiReady(room, at(1, T0), { ready: true, game: 1 }));
  assert.equal(ok(setMultiReady(room, at(1, T0), { ready: true, game: 1 })), room);
  room = ok(joinMulti(room, 't2', T0));
  room = ok(joinMulti(room, 't3', T0));
  room = ok(setMultiReady(room, at(2, T0), { ready: true, game: 1 }));
  room = ok(setMultiReady(room, at(3, T0), { ready: true, game: 1 }));
  room = ok(joinMulti(room, 't4', T0));
  assert.deepEqual([room.status, room.turn, room.startedAt, room.turnStartedAt], ['waiting', 0, null, null]);
  assert.deepEqual(multiView(room, null, T0).ready, [1, 2, 3]);
  assert.deepEqual([seatOf(room, 't1'), seatOf(room, 't3'), seatOf(room, 'nope')], [1, 3, null]);
  assert.match(err(joinMulti(room, 't5', T0)), /full/);
  assert.match(err(moveMulti(room, at(1, T0), L('H8'))), /not in progress/);
  assert.match(err(startMulti(room, at(1, T0))), /ready/);
  room = ok(setMultiReady(room, at(2, T0), { ready: false, game: 1 }));
  room = ok(setMultiReady(room, at(4, T0), { ready: true, game: 1 }));
  assert.deepEqual([room.status, room.ready], ['waiting', [1, 3, 4]]);
  room = ok(setMultiReady(room, at(2, T0 + 5000), { ready: true, game: 1 }));
  assert.deepEqual([room.status, room.turn, room.ready], ['playing', 1, []]);
  assert.equal(room.startedAt, T0 + 5000);
  assert.equal(room.turnStartedAt, T0 + 5000);
  assert.match(err(setMultiReady(room, at(2, T0 + 5001), { ready: false, game: 1 })), /started/);
  assert.match(err(joinMulti(room, 't5', T0 + 5001)), /started/);
});

test('seat 1 can start early with 3 or more; the room shrinks to them', () => {
  let room = createMultiRoom({ code: 'ABCDE', hostToken: 't1', players: 6 }, T0);
  room = ok(joinMulti(room, 't2', T0));
  assert.match(err(startMulti(room, at(1, T0))), /at least 3/);
  room = ok(joinMulti(room, 't3', T0));
  room = ok(setMultiReady(room, at(1, T0), { ready: true, game: 1 }));
  room = ok(setMultiReady(room, at(2, T0), { ready: true, game: 1 }));
  assert.match(err(startMulti(room, at(1, T0))), /ready/);
  room = ok(setMultiReady(room, at(3, T0), { ready: true, game: 1 }));
  assert.match(err(startMulti(room, at(2, T0))), /created the room/);
  room = ok(startMulti(room, at(1, T0)));
  assert.deepEqual([room.status, room.players, room.tokens.length], ['playing', 3, 4]);
  assert.deepEqual(room.ready, []);
});

test('turns go round the seats; only the player to move may move', () => {
  let room = full(3);
  assert.match(err(moveMulti(room, at(2, T0), L('H8'))), /not your turn/);
  room = ok(moveMulti(room, at(1, T0), L('H8')));
  assert.match(err(moveMulti(room, at(2, T0), L('H8'))), /invalid/);
  room = ok(moveMulti(room, at(2, T0), L('H9')));
  room = ok(moveMulti(room, at(3, T0), L('H10')));
  assert.equal(room.turn, 1);
  const b = boardOf(room);
  assert.deepEqual([b[L('H8')], b[L('H9')], b[L('H10')]], [1, 2, 3]);
});

test('five of one seat wins', () => {
  let room = full(3);
  const p1 = ['A1', 'B1', 'C1', 'D1', 'E1'];
  const p2 = ['J4', 'B6', 'M9', 'E13', 'L2'];
  const p3 = ['H8', 'K12', 'C14', 'N3', 'F11'];
  for (let i = 0; i < 5 && room.status === 'playing'; i++) {
    room = ok(moveMulti(room, at(1, T0), L(p1[i])));
    if (room.status !== 'playing') break;
    room = ok(moveMulti(room, at(2, T0), L(p2[i])));
    room = ok(moveMulti(room, at(3, T0), L(p3[i])));
  }
  assert.deepEqual([room.status, room.winner, room.reason, room.winLine?.length], ['finished', 1, 'five', 5]);
});

test('a player who leaves is skipped; the last one left wins', () => {
  let room = full(3);
  room = ok(moveMulti(room, at(1, T0), L('H8')));
  room = ok(leaveMulti(room, at(2, T0))); // it was seat 2's turn
  assert.equal(room.turn, 3);
  room = ok(moveMulti(room, at(3, T0), L('H9')));
  assert.equal(room.turn, 1);
  assert.equal(boardOf(room)[L('H8')], 1);
  room = ok(leaveMulti(room, at(1, T0)));
  assert.deepEqual([room.status, room.winner, room.reason], ['finished', 3, 'last']);
});

test('the turn of a player offline for 30 s passes on, one turn at a time after a grace', () => {
  let room = full(4);
  let now = T0 + OFFLINE_SKIP_MS + 1;
  // seats 1 and 2 have been away since T0; seats 3 and 4 are online
  room = { ...room, seen: [0, T0, T0, now, now] };
  const passed = skipOffline(room, now);
  assert.deepEqual([passed?.turn, passed?.skipped], [2, 1]);
  // seat 2's turn has only just begun: it gets the grace too
  assert.equal(skipOffline(passed!, now), null);
  now += TURN_GRACE_MS;
  const again = skipOffline({ ...passed!, seen: [0, T0, T0, now, now] }, now);
  assert.deepEqual([again?.turn, again?.skipped], [3, 2]);
  // nobody else online: nothing is skipped
  assert.equal(skipOffline({ ...room, seen: [0, T0, T0, T0, T0] }, now), null);
  // the player to move is online: nothing is skipped
  assert.equal(skipOffline({ ...room, seen: [0, now, T0, now, now] }, now), null);
});

test('a player who stepped away keeps their first turn for the grace period', () => {
  // Seat 1 confirmed and stepped away for 40 s while the other seats joined and confirmed.
  let room = createMultiRoom({ code: 'ABCDE', hostToken: 't1', players: 3 }, T0);
  room = ok(setMultiReady(room, at(1, T0), { ready: true, game: 1 }));
  room = ok(joinMulti(room, 't2', T0 + 40_000));
  room = ok(joinMulti(room, 't3', T0 + 40_000));
  room = ok(setMultiReady(room, at(2, T0 + 40_000), { ready: true, game: 1 }));
  room = ok(setMultiReady(room, at(3, T0 + 40_000), { ready: true, game: 1 }));
  // seats 2 and 3 keep polling; seat 1 is still away
  const polledAt = (t: number) => ({ ...room, seen: [0, T0, t, t] });
  assert.equal(skipOffline(polledAt(T0 + 41_000), T0 + 41_000), null);
  const graceOver = T0 + 40_000 + TURN_GRACE_MS;
  assert.equal(skipOffline(polledAt(graceOver), graceOver)?.turn, 2);
});

test('if seat 1 is gone, anyone seated may start only with all confirmations including the host', () => {
  let room = createMultiRoom({ code: 'ABCDE', hostToken: 't1', players: 6 }, T0);
  room = ok(joinMulti(room, 't2', T0));
  room = ok(joinMulti(room, 't3', T0));
  room = ok(setMultiReady(room, at(2, T0), { ready: true, game: 1 }));
  room = ok(setMultiReady(room, at(3, T0), { ready: true, game: 1 }));
  assert.match(err(startMulti(room, at(2, T0 + OFFLINE_SKIP_MS))), /ready/);
  room = ok(setMultiReady(room, at(1, T0), { ready: true, game: 1 }));
  assert.match(err(startMulti(room, at(2, T0 + 1000))), /created the room/);
  assert.equal(multiView(room, 2, T0 + OFFLINE_SKIP_MS).hostAway, true);
  room = ok(startMulti(room, at(2, T0 + OFFLINE_SKIP_MS)));
  assert.deepEqual([room.status, room.players], ['playing', 3]);
});

test('the result remains until all seats opt in again, then the board clears and the first mover rotates', () => {
  let room = full(3);
  room = ok(moveMulti(room, at(1, T0), L('H8')));
  room = ok(leaveMulti(room, at(2, T0)));
  room = ok(leaveMulti(room, at(3, T0)));
  assert.equal(room.status, 'finished');
  assert.match(err(setMultiReady(room, at(1, T0), { ready: true, game: 1 })), /wrong game/);
  room = ok(newGameMulti(room, at(2, T0 + 5)));
  room = ok(setMultiReady(room, at(1, T0 + 6), { ready: true, game: 2 }));
  assert.deepEqual([room.status, room.game, room.moves, room.winner], ['finished', 1, [L('H8')], 1]);
  room = ok(setMultiReady(room, at(3, T0 + 7), { ready: true, game: 2 }));
  assert.deepEqual(room.ready, []);
  assert.equal(room.startedAt, T0 + 7);
  assert.deepEqual(
    [room.status, room.game, room.first, room.turn, room.out.length, room.moves.length],
    ['playing', 2, 2, 2, 0, 0],
  );
});

test('the view hides the tokens and says who is online', () => {
  const room = { ...full(3), seen: [0, T0, T0 - 60_000, T0] };
  const v = multiView(room, 2, T0);
  assert.ok(!JSON.stringify(v).includes('t1'));
  assert.deepEqual(v.joined, [false, true, true, true]);
  assert.deepEqual(v.online, [false, true, false, true]);
  assert.equal(v.you, 2);
});
