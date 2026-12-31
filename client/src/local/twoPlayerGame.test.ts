import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CENTER } from '@gomoku/shared/rules';
import {
  canUndoTwoPlayerMove,
  placeTwoPlayerMove,
  startTwoPlayerGame,
  twoPlayerClock,
  undoTwoPlayerMove,
} from './twoPlayerGame.ts';

test('the full thinking time is banked when turns change, even between UI ticks', () => {
  const first = startTwoPlayerGame({ bot: false, blackIs: 0, minutes: 3 }, 1_000);
  const second = placeTwoPlayerMove(first, { cell: CENTER, expectedMoves: first.moves }, 1_175);
  assert.deepEqual(second.clock, [179_825, 180_000]);
  assert.deepEqual(twoPlayerClock(second, 1_300), [179_825, 179_875]);
  const undone = undoTwoPlayerMove(second, 1_300);
  assert.deepEqual(undone.clock, [179_825, 179_875]);
  assert.deepEqual(undone.moves, []);
});

test('a move at the deadline loses before placing a stone', () => {
  const first = startTwoPlayerGame({ bot: false, blackIs: 0, minutes: 3 }, 1_000);
  const over = placeTwoPlayerMove(first, { cell: CENTER, expectedMoves: first.moves }, 181_000);
  assert.deepEqual(over.result, { winner: 2, reason: 'time' });
  assert.deepEqual(over.clock, [0, 180_000]);
  assert.deepEqual(over.moves, []);
});

test('undo keeps a bot opening and discards a worker reply for the old position', () => {
  const started = startTwoPlayerGame({ bot: true, blackIs: 1, minutes: 0 }, 0);
  const opened = placeTwoPlayerMove(started, { cell: CENTER, expectedMoves: started.moves }, 1);
  assert.equal(canUndoTwoPlayerMove(opened), false);
  const played = placeTwoPlayerMove(opened, { cell: CENTER + 1, expectedMoves: opened.moves }, 2);
  const undone = undoTwoPlayerMove(played, 3);
  assert.deepEqual(undone.moves, [CENTER]);
  assert.equal(placeTwoPlayerMove(undone, { cell: CENTER + 2, expectedMoves: played.moves }, 4), undone);
});
