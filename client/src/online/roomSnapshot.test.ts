import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { RoomView } from '@gomoku/shared/room';
import { acceptTwoPlayerRoom, onlineTwoPlayerClock } from './roomSnapshot.ts';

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
  const snapshot = acceptTwoPlayerRoom(null, current, 100);
  const older = { ...current, version: 3 };
  assert.equal(acceptTwoPlayerRoom(snapshot, older, 400), snapshot);
  assert.deepEqual(onlineTwoPlayerClock(snapshot, 600), [19_500, 25_000]);
  const poll = acceptTwoPlayerRoom(snapshot, { ...current, moves: [...current.moves] }, 650);
  assert.equal(poll.moves, snapshot.moves);
});

test('local clock interpolation charges only the time after an accepted pause ends', () => {
  const paused: RoomView = { ...current, pause: { by: 1, seconds: 5, state: 'on', msLeft: 300 } };
  const snapshot = acceptTwoPlayerRoom(null, paused, 100);
  assert.deepEqual(onlineTwoPlayerClock(snapshot, 399), [20_000, 25_000]);
  assert.deepEqual(onlineTwoPlayerClock(snapshot, 600), [19_800, 25_000]);
});
