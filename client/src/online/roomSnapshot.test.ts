import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { RoomView } from '@gomoku/shared/room';
import { acceptRoom, currentPause, onlineSeatClock, onlineTwoPlayerClock } from './roomSnapshot.ts';

const current: RoomView = {
  code: 'ABCDE',
  status: 'playing',
  you: 1,
  turn: 1,
  moves: [112, 113],
  winner: null,
  reason: null,
  winLine: null,
  minutes: 3,
  clock: [20_000, 25_000],
  undoBy: null,
  rematchBy: null,
  joined: [true, true],
  ready: [],
  online: [true, true],
  pause: null,
  spectators: 0,
  game: 1,
  version: 4,
};

test('late snapshots do not change clock anchors and same-position polls reuse the moves', () => {
  const snapshot = acceptRoom(null, current, 100);
  const older = { ...current, version: 3 };
  assert.equal(acceptRoom(snapshot, older, 400), snapshot);
  assert.deepEqual(onlineTwoPlayerClock(snapshot, 600), [19_500, 25_000]);
  const poll = acceptRoom(snapshot, { ...current, moves: [...current.moves] }, 650);
  assert.equal(poll.moves, snapshot.moves);
});

test('local clock interpolation charges only the time after an accepted pause ends', () => {
  const paused: RoomView = { ...current, pause: { by: 1, seconds: 5, state: 'on', msLeft: 300 } };
  const snapshot = acceptRoom(null, paused, 100);
  assert.deepEqual(onlineTwoPlayerClock(snapshot, 399), [20_000, 25_000]);
  assert.deepEqual(onlineTwoPlayerClock(snapshot, 600), [19_800, 25_000]);
});

test('a time-out is over when its time is, whatever the last answer said', () => {
  const asked: RoomView = { ...current, pause: { by: 2, seconds: 5, state: 'asked', msLeft: 1200 } };
  const snapshot = acceptRoom(null, asked, 100);
  assert.deepEqual(currentPause(snapshot, 100), { by: 2, seconds: 5, state: 'asked', secondsLeft: 2 });
  assert.equal(currentPause(snapshot, 1299)?.secondsLeft, 1);
  assert.equal(currentPause(snapshot, 1300), null);
  assert.equal(currentPause({ ...snapshot, status: 'finished' }, 100), null);
});

test('only the seat to move loses time between two answers', () => {
  const room = { status: 'playing', turn: 2, clock: [0, 9000, 5000, 7000], version: 1 } as MultiRoomView;
  const snapshot = acceptRoom(null, room, 1000);
  assert.deepEqual(
    [1, 2, 3].map((seat) => onlineSeatClock(snapshot, seat, 3500)),
    [9000, 2500, 7000],
  );
  assert.equal(onlineSeatClock(snapshot, 2, 60_000), 0);
  assert.equal(onlineSeatClock({ ...snapshot, clock: null }, 2, 3500), null);
});
