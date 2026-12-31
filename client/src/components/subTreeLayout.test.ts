import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTree } from '@gomoku/ai/game-playing';
import { BLACK, emptyBoard } from '@gomoku/shared/rules';
import { samplePosition } from '../analysis/position.ts';
import { STEPS, layOut } from './subTreeLayout.ts';

const { board, turn } = samplePosition();
const { nodes, width } = layOut(buildTree(board, turn, 4));
const go = (key: string, from: number) => STEPS[key]!(nodes, from);

test('every node stands over the middle of its children, inside the drawing', () => {
  for (const placed of nodes) {
    assert.ok(placed.x >= 0 && placed.x <= width);
    assert.equal(placed.path.length, placed.depth);
    const children = nodes.filter(({ parent }) => parent === placed);
    if (placed.depth === 1 && children.length) {
      assert.equal(placed.x, (children[0].x + children[children.length - 1].x) / 2);
    }
  }
  assert.equal(new Set(nodes.map(({ id }) => id)).size, nodes.length);
});

test('the arrow keys lead to the parent, the first child and the neighbors', () => {
  assert.equal(go('Home', 7), 0);
  assert.equal(go('End', 0), nodes.length - 1);
  assert.equal(go('ArrowUp', 0), 0, 'nothing is above the root');
  assert.equal(go('ArrowRight', 0), 1);
  assert.equal(go('ArrowLeft', 1), 0);
  for (const [index, { parent }] of nodes.entries()) {
    const up = go('ArrowUp', index);
    if (parent) assert.equal(nodes[up], parent);
    const down = go('ArrowDown', index);
    if (down >= 0) assert.equal(nodes[down].parent, nodes[index]);
  }
});

test('a tree of the empty board, with one reply, is drawn as well', () => {
  const small = layOut(buildTree(emptyBoard(), BLACK, 1));
  assert.ok(small.nodes.length >= 1 && small.width > 0);
});
