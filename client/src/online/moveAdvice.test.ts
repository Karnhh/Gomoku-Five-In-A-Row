import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MoveAdviceLog } from './moveAdvice.ts';

const start = { game: 1, moves: [], you: 1 };
const thinking = { timeMs: 1000, result: null, complete: false };
const result = {
  best: 0,
  score: 0,
  moves: [
    { cell: 0, score: 0, pv: [0] },
    { cell: 112, score: -8, pv: [112] },
  ],
  depth: 2,
  nodes: 20,
  cutoffs: 2,
  timeMs: 90,
  iterations: [],
};

test('the move log preserves ranks, zero scores and cell zero for both room modes', () => {
  const log = new MoveAdviceLog();
  log.observe(start);
  const visible = { ...thinking, result, complete: true };
  assert.deepEqual(log.forMove(0, 112, visible), {
    on: true,
    timeMs: 1000,
    rank: 2,
    shown: 2,
    depth: 2,
    best: 0,
    score: 0,
    changes: 0,
    stops: 0,
    done: true,
  });
  assert.equal(log.forMove(0, 0, visible).rank, 1);
  assert.equal(log.forMove(0, 7, visible).rank, null);
});

test('disabled advice, pending results and a search with no moves remain distinct', () => {
  const log = new MoveAdviceLog();
  log.observe(start);
  log.stop();
  assert.deepEqual(log.forMove(0, 112, null), {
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
  });
  log.observe({ ...start, moves: [112, 113] });
  assert.deepEqual(log.forMove(2, 114, thinking), {
    on: true,
    timeMs: 1000,
    rank: null,
    shown: 0,
    depth: null,
    best: null,
    score: null,
    changes: 0,
    stops: 0,
    done: false,
  });
  const empty = log.forMove(2, 114, { ...thinking, result: { ...result, best: -1, moves: [] } });
  assert.equal(empty.best, null);
  assert.equal(empty.score, null);
});

test('retries keep counts until a snapshot confirms the move, including a lost HTTP reply', () => {
  const log = new MoveAdviceLog();
  log.observe(start);
  log.changeTime();
  log.stop();
  const first = log.forMove(0, 112, thinking);
  log.observe(start);
  assert.deepEqual(log.forMove(0, 112, thinking), first);
  assert.equal(first.changes, 1);
  assert.equal(first.stops, 1);

  log.stop();
  const nextTurn = { ...start, moves: [112, 113] };
  log.observe(nextTurn);
  log.observe(nextTurn);
  const next = log.forMove(2, 114, thinking);
  assert.equal(next.changes, 0);
  assert.equal(next.stops, 1);
});

test('a skipped multiplayer turn cannot acknowledge another seat’s move or leak into a rematch', () => {
  const log = new MoveAdviceLog();
  const room = { ...start, you: 3, by: [] };
  log.observe(room);
  log.changeTime();
  log.forMove(0, 112, thinking);
  log.observe({ ...room, moves: [112], by: [1] });
  assert.equal(log.forMove(1, 113, thinking).changes, 1);
  log.observe({ ...room, moves: [112, 113], by: [1, 3] });
  assert.equal(log.forMove(2, 115, thinking).changes, 0);
  log.stop();
  log.observe({ ...room, game: 2 });
  assert.equal(log.forMove(0, 112, thinking).stops, 0);
});
