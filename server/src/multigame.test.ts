// Unit tests for the 3–8 player room logic in multigame.ts (pure functions, fake clock).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lastOf } from '@gomoku/shared/lists';
import { drawnGame } from '@gomoku/shared/testDraw';
import { point } from '@gomoku/shared/testPoint';
import {
  OFFLINE_SKIP_MS,
  TURN_GRACE_MS,
  boardOf,
  createMultiRoom,
  expireClocks,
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
import { ok, refused } from './testResults.ts';

const T0 = 1_000_000;
/** Who acts, and when. */
const at = (seat: number, now: number) => ({ seat, now });
/** The words of a refusal. */
const err = (answer: MultiResult): string => refused(answer).error;

/** A room of so many seats, all taken (tokens t1…tn), game started at T0. */
function full(players: number): MultiRoom {
  let room = createMultiRoom({ code: 'ABCDE', hostToken: 't1', players }, T0);
  for (let seat = 2; seat <= players; seat++) room = ok(joinMulti(room, `t${seat}`, T0));
  for (let seat = 1; seat <= players; seat++) room = ok(setMultiReady(room, at(seat, T0), { ready: true, game: 1 }));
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
  assert.match(err(moveMulti(room, at(1, T0), point('H8'))), /not in progress/);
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
  assert.match(err(moveMulti(room, at(2, T0), point('H8'))), /not your turn/);
  room = ok(moveMulti(room, at(1, T0), point('H8')));
  assert.match(err(moveMulti(room, at(2, T0), point('H8'))), /invalid/);
  room = ok(moveMulti(room, at(2, T0), point('H9')));
  room = ok(moveMulti(room, at(3, T0), point('H10')));
  assert.equal(room.turn, 1);
  const b = boardOf(room);
  assert.deepEqual([b[point('H8')], b[point('H9')], b[point('H10')]], [1, 2, 3]);
});

test('five of one seat wins', () => {
  let room = full(3);
  const p1 = ['A1', 'B1', 'C1', 'D1', 'E1'];
  const p2 = ['J4', 'B6', 'M9', 'E13', 'L2'];
  const p3 = ['H8', 'K12', 'C14', 'N3', 'F11'];
  for (let i = 0; i < 5 && room.status === 'playing'; i++) {
    room = ok(moveMulti(room, at(1, T0), point(p1[i])));
    if (room.status !== 'playing') break;
    room = ok(moveMulti(room, at(2, T0), point(p2[i])));
    room = ok(moveMulti(room, at(3, T0), point(p3[i])));
  }
  assert.deepEqual([room.status, room.winner, room.reason, room.winLine?.length], ['finished', 1, 'five', 5]);
});

test('a full board without five is a draw', () => {
  const cells = drawnGame(5);
  const room = cells.reduce((before, cell, i) => ok(moveMulti(before, at((i % 5) + 1, T0 + i), cell)), full(5));
  assert.deepEqual([room.status, room.winner, room.reason, room.winLine], ['finished', 0, 'draw', null]);
});

test('a player who leaves is skipped; the last one left wins', () => {
  let room = full(3);
  room = ok(moveMulti(room, at(1, T0), point('H8')));
  room = ok(leaveMulti(room, at(2, T0))); // it was seat 2's turn
  assert.equal(room.turn, 3);
  room = ok(moveMulti(room, at(3, T0), point('H9')));
  assert.equal(room.turn, 1);
  assert.equal(boardOf(room)[point('H8')], 1);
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

/** A timed room of three that began at T0, with the seats that have no moves yet. */
function timed(minutes = 3): MultiRoom {
  let room = createMultiRoom({ code: 'ABCDE', hostToken: 't1', players: 3, minutes }, T0);
  for (const seat of [2, 3]) room = ok(joinMulti(room, `t${seat}`, T0));
  for (const seat of [1, 2, 3]) room = ok(setMultiReady(room, at(seat, T0), { ready: true, game: 1 }));
  return room;
}

/** The room after looking at its clocks at these times. */
const lookedAt = (room: MultiRoom, times: readonly number[]): MultiRoom =>
  times.reduce((latest, time) => lastOf(expireClocks(latest, time))?.room ?? latest, room);

test('the clocks do not care how often somebody looks at them', () => {
  const minute = 60_000;
  const start = ok(moveMulti(timed(), at(1, T0 + 10_000), point('H8'))); // seat 1 used 10 s
  for (const end of [1, 3, 4, 5.9, 6, 7, 60].map((minutes) => T0 + 10_000 + minutes * minute)) {
    const often = Array.from({ length: Math.ceil((end - T0) / 1000) }, (_, second) => T0 + second * 1000);
    const [once, every] = [lookedAt(start, [end]), lookedAt(start, [...often, end])];
    assert.deepEqual(once, every);
    assert.deepEqual(multiView(once, null, end), multiView(every, null, end));
  }
  // seat 2 runs out after 3 minutes and seat 3 after 6; seat 1 is left
  const expired = expireClocks(start, T0 + 60 * minute);
  assert.deepEqual(
    expired.map(({ seat, at: time }) => [seat, time - T0]),
    [
      [2, 190_000],
      [3, 370_000],
    ],
  );
  const { room } = expired[1];
  assert.deepEqual([room.status, room.winner, room.reason, room.clock], ['finished', 1, 'time', [0, 170_000, 0, 0]]);
  assert.deepEqual(expireClocks(room, T0 + 90 * minute), []);
  assert.deepEqual(expireClocks(full(3), T0 + 90 * minute), []); // a room without clocks
});

test('a move or a withdrawal counts only for the turn and the game it was made in', () => {
  const next = (room: MultiRoom) => ({ ...room, version: room.version + 1 });
  let room = next(full(3));
  const saw = room.version;
  for (const [i, label] of ['H8', 'H9', 'H10'].entries()) {
    room = next(ok(moveMulti(room, { ...at(i + 1, T0), saw: room.version }, point(label))));
  }
  // it is the turn of seat 1 again when another tab of theirs sends its move
  assert.match(err(moveMulti(room, { ...at(1, T0), saw }, point('J8'))), /changed/);
  assert.equal(ok(moveMulti(room, { ...at(1, T0), saw: room.version }, point('J8'))).moves.length, 4);
  room = next(ok(leaveMulti(next(ok(leaveMulti(room, at(2, T0)))), at(3, T0))));
  for (const seat of [1, 2, 3]) room = next(ok(setMultiReady(room, at(seat, T0), { ready: true, game: 2 })));
  assert.equal(room.game, 2);
  assert.match(err(leaveMulti(room, { ...at(1, T0), saw })), /changed/);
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
  room = ok(moveMulti(room, at(1, T0), point('H8')));
  room = ok(leaveMulti(room, at(2, T0)));
  room = ok(leaveMulti(room, at(3, T0)));
  assert.equal(room.status, 'finished');
  assert.match(err(setMultiReady(room, at(1, T0), { ready: true, game: 1 })), /wrong game/);
  room = ok(newGameMulti(room, at(2, T0 + 5)));
  room = ok(setMultiReady(room, at(1, T0 + 6), { ready: true, game: 2 }));
  assert.deepEqual([room.status, room.game, room.moves, room.winner], ['finished', 1, [point('H8')], 1]);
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
  const seen = multiView(room, 2, T0);
  assert.ok(!JSON.stringify(seen).includes('t1'));
  assert.deepEqual(seen.joined, [false, true, true, true]);
  assert.deepEqual(seen.online, [false, true, false, true]);
  assert.equal(seen.you, 2);
});
