import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStrayTap } from './strayTap.ts';
import type { Press } from './strayTap.ts';

const button = {};
const ready: Press = { x: 180, y: 500, control: button, label: 'Ready' };

test('a double tap does not press the button that took the place of the first one', () => {
  // the same button with a new meaning, another button, and the board
  assert.equal(isStrayTap(ready, { ...ready, label: 'Cancel' }, 180), true);
  assert.equal(isStrayTap(ready, { ...ready, x: 186, y: 495, control: {}, label: 'Leave game' }, 180), true);
  assert.equal(isStrayTap(ready, { ...ready, control: null, label: '' }, 180), true);
});

test('nor one that is not on the screen yet, however long that takes', () => {
  assert.equal(isStrayTap(ready, { ...ready, label: 'Cancel' }, null), true);
  assert.equal(isStrayTap(ready, { ...ready, control: null, label: '' }, null), true);
});

test('presses that are meant still count', () => {
  assert.equal(isStrayTap(null, ready, null), false, 'the first press');
  assert.equal(isStrayTap(ready, ready, 120), false, 'the same button again, such as Undo twice');
  assert.equal(isStrayTap(ready, ready, null), false, 'the same button before the screen changed');
  assert.equal(isStrayTap(ready, { ...ready, label: 'Cancel' }, 600), false, 'after a moment');
  assert.equal(isStrayTap(ready, { ...ready, x: 240, control: {}, label: 'Resign' }, 180), false, 'elsewhere');
  const board = { ...ready, control: null, label: '' };
  assert.equal(isStrayTap(board, board, 150), false, 'the second tap that confirms a move');
});
