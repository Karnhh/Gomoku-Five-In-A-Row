import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStrayTap } from './strayTap.ts';
import type { Press } from './strayTap.ts';

const button = {};
const ready: Press = { time: 1000, x: 180, y: 500, control: button, label: 'Ready' };

test('a double tap does not press the button that took the place of the first one', () => {
  // the same button with a new meaning, another button, and the board
  assert.equal(isStrayTap(ready, { ...ready, time: 1180, label: 'Cancel' }), true);
  assert.equal(isStrayTap(ready, { ...ready, time: 1180, x: 186, y: 495, control: {}, label: 'Leave game' }), true);
  assert.equal(isStrayTap(ready, { ...ready, time: 1180, control: null, label: '' }), true);
});

test('presses that are meant still count', () => {
  assert.equal(isStrayTap(null, ready), false, 'the first press');
  assert.equal(isStrayTap(ready, { ...ready, time: 1120 }), false, 'the same button again, such as Undo twice');
  assert.equal(isStrayTap(ready, { ...ready, time: 1600, label: 'Cancel' }), false, 'after a moment');
  assert.equal(isStrayTap(ready, { ...ready, time: 1180, x: 240, control: {}, label: 'Resign' }), false, 'elsewhere');
  const board = { ...ready, control: null, label: '' };
  assert.equal(isStrayTap(board, { ...board, time: 1150 }), false, 'the second tap that confirms a move');
});
