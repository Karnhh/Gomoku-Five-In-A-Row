import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CENTER } from '@gomoku/shared/rules';
import { expireMultiplayerTurn, placeMultiplayerMove, startMultiplayerGame } from './multiplayerGame.ts';

test('expired seats keep their stones and cannot move when the turn cycles', () => {
  const start = startMultiplayerGame(3, 3, 0);
  const first = placeMultiplayerMove(start, CENTER, 1, 1_000);
  const second = placeMultiplayerMove(first, CENTER + 1, 2, 2_000);
  const third = placeMultiplayerMove(second, CENTER + 2, 3, 3_000);
  const expired = placeMultiplayerMove(third, CENTER + 3, 1, 182_000);
  assert.deepEqual([expired.moves, expired.by, expired.turn, expired.out], [third.moves, third.by, 2, [1]]);
  const later = expireMultiplayerTurn(expired, 361_000);
  assert.deepEqual(later.result, { winner: 3, reason: 'time' });
});
