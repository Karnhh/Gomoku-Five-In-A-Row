// Unit tests for the two-player search and evaluation in engine.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardFromLabels, emptyBoard, CELLS, CENTER } from '@gomoku/shared/rules';
import { searchFrom } from './alphaBeta.ts';
import { WIN_THRESHOLD, buildTree, evalBreakdown, search } from './engine.ts';
import { Position } from './position.ts';
import { WINDOW_COUNT } from './windows.ts';
import { point } from '@gomoku/shared/testPoint';

const fixed = { timeMs: Infinity };

test('there are 572 windows of five on a 15×15 board', () => {
  assert.equal(WINDOW_COUNT, 572);
});

test('empty board: the only candidate is the center', () => {
  const result = search(emptyBoard(), 1, { ...fixed, maxDepth: 2 });
  assert.equal(result.best, CENTER);
});

test('make/unmake restores the position', () => {
  const pos = new Position(boardFromLabels('H8 I9', 'G8'), 1);
  const before = pos.evaluate();
  const snapshot = [pos.features(1), pos.features(2), pos.candidates(CELLS), pos.nearbyEmpty()];
  for (const cell of pos.candidates(8)) {
    pos.make(cell);
    pos.unmake(cell);
  }
  assert.equal(pos.evaluate(), before);
  assert.deepEqual([pos.features(1), pos.features(2), pos.candidates(CELLS), pos.nearbyEmpty()], snapshot);
});

test('takes an immediate win', () => {
  const b = boardFromLabels('E8 F8 G8 H8', 'E9 F9 G9');
  const result = search(b, 1, { ...fixed, maxDepth: 3 });
  assert.ok([point('D8'), point('I8')].includes(result.best));
  assert.ok(result.score >= WIN_THRESHOLD);
});

test('blocks a four', () => {
  const b = boardFromLabels('E8 F8 G8 H8', 'D8 F9 G9');
  const result = search(b, 2, { ...fixed, maxDepth: 3 });
  assert.equal(result.best, point('I8'));
});

test('blocks an open three before it becomes an open four', () => {
  const b = boardFromLabels('F8 G8 H8', 'F9 H10');
  const result = search(b, 2, { ...fixed, maxDepth: 4 });
  assert.ok([point('E8'), point('I8'), point('D8'), point('J8')].includes(result.best), `played ${result.best}`);
});

test('finds the 4-3 fork', () => {
  // I8 makes a four on row 8 and an open three on column I
  const b = boardFromLabels('F8 G8 H8 I9 I10', 'E8 F10 G11 J12');
  const result = search(b, 1, { ...fixed, maxDepth: 5 });
  assert.equal(result.best, point('I8'));
  assert.ok(result.score >= WIN_THRESHOLD);
});

test('α–β returns the same value as plain minimax with fewer nodes', () => {
  const b = boardFromLabels('H8 I9 G9 H10', 'H9 G8 J10 I8');
  const base = { ...fixed, minDepth: 4, maxDepth: 4, width: 6, rootWidth: 6, exactRoot: false };
  const mm = search(b, 1, { ...base, alphaBeta: false });
  const worst = search(b, 1, { ...base, order: 'worst' });
  const ab = search(b, 1, { ...base, order: 'best' });
  assert.equal(ab.score, mm.score);
  assert.equal(worst.score, mm.score);
  assert.ok(ab.nodes < mm.nodes);
  assert.ok(ab.nodes <= worst.nodes, `${ab.nodes} vs ${worst.nodes}`);
  assert.equal(mm.cutoffs, 0);
});

test('a faster engine visits the same positions and finds the same as this one did', () => {
  const b = boardFromLabels('H8 I9 G9 H10', 'H9 G8 J10 I8');
  const base = { ...fixed, minDepth: 4, maxDepth: 4, width: 6, rootWidth: 6 };
  for (const [alphaBeta, exactRoot, nodes, cutoffs] of [
    [false, false, 1554, 0],
    [true, false, 276, 60],
    [true, true, 493, 56],
  ] as const) {
    const result = search(b, 1, { ...base, alphaBeta, exactRoot });
    assert.deepEqual([result.best, result.score, result.nodes, result.cutoffs], [110, 206, nodes, cutoffs]);
  }
});

test('a search that runs out of time in the middle leaves the position as it was', () => {
  const pos = new Position(boardFromLabels('H8 I9 G9 H10', 'H9 G8 J10 I8'), 1);
  const state = () => [pos.side, pos.evaluate(), pos.candidates(CELLS), pos.features(1), pos.features(2)];
  const before = state();
  // the clock is looked at after 1,024 positions, which is before the first of these iterations is done
  const result = searchFrom(pos, { timeMs: 0, minDepth: 6, maxDepth: 6 });
  assert.equal(result.depth, 0);
  assert.deepEqual(state(), before);
});

test('the time limit stops the search and keeps the last full iteration', () => {
  const b = boardFromLabels('H8 I9 G9 H10', 'H9 G8 J10 I8');
  const result = search(b, 1, { timeMs: 60, maxDepth: 30 });
  assert.ok(result.depth >= 1);
  assert.ok(result.timeMs < 1500);
  assert.equal(result.iterations.length, result.depth);
});

test('sub-tree: root value matches a depth-2 search and pruned leaves are flagged', () => {
  const b = boardFromLabels('H8 I9 G9 H10', 'H9 G8 J10 I8');
  const t = buildTree(b, 1, 5, 2);
  const result = search(b, 1, { ...fixed, minDepth: 2, maxDepth: 2, width: 5, rootWidth: 5 });
  assert.equal(t.root.value, result.score);
  assert.equal(t.root.children.length, 5);
  assert.equal(t.evaluated + t.pruned, t.leaves);
  const flagged = t.root.children.flatMap((child) => child.children).filter((child) => child.pruned).length;
  assert.equal(flagged, t.pruned);
  assert.ok(t.root.children.some((child) => child.best));
});

test('eval features count open windows', () => {
  // one lone stone in the center sits in 20 windows
  const breakdown = evalBreakdown(boardFromLabels('H8', ''), 2);
  assert.equal(breakdown.black[1], 20);
  assert.equal(breakdown.score, -20);
  assert.equal(breakdown.candidates.length, 24);
});
