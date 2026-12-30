// Unit tests for the 3–8 player rules in multi.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { point } from './testPoint.ts';
import { MAX_PLAYERS, MIN_PLAYERS, boardFromSeats, nextActiveSeat, outcomeAfter, isPlayerCount } from './multi.ts';

/** What the last of these moves did, with n players in turn. */
function lastOutcome(moves: number[], players: number) {
  const seats = moves.map((_, i) => (i % players) + 1);
  return outcomeAfter(boardFromSeats(moves, seats), moves.at(-1)!);
}

test('players take turns 1…n and wrap round, past those who left', () => {
  assert.deepEqual(
    [1, 2, 3, 4].map((seat) => nextActiveSeat(seat, 4, [])),
    [2, 3, 4, 1],
  );
  assert.equal(nextActiveSeat(2, 5, [3, 4]), 5);
  assert.equal(nextActiveSeat(4, 5, [5, 1]), 2);
});

test('3 to 8 players are allowed', () => {
  assert.equal(MIN_PLAYERS, 3);
  assert.equal(MAX_PLAYERS, 8);
  assert.ok(isPlayerCount(3) && isPlayerCount(8));
  assert.ok(!isPlayerCount(2) && !isPlayerCount(9) && !isPlayerCount(4.5));
});

test('the board stores each stone as its player number', () => {
  const b = boardFromSeats([point('H8'), point('H9'), point('H10'), point('H11'), point('H12')], [1, 2, 3, 4, 5]);
  assert.deepEqual(
    [b[point('H8')], b[point('H9')], b[point('H10')], b[point('H11')], b[point('H12')]],
    [1, 2, 3, 4, 5],
  );
});

test('five stones of one player win, whichever player it is', () => {
  // 3 players; player 3 plays A1…E1 while players 1 and 2 play scattered points
  const p1 = ['H8', 'K12', 'C14', 'N3', 'F11'];
  const p2 = ['J4', 'B6', 'M9', 'E13', 'L2'];
  const p3 = ['A1', 'B1', 'C1', 'D1', 'E1'];
  const moves = p3.flatMap((label, i) => [point(p1[i]), point(p2[i]), point(label)]);
  assert.equal(lastOutcome(moves.slice(0, -1), 3), null);
  const outcome = lastOutcome(moves, 3);
  assert.deepEqual(outcome?.kind === 'five' && [outcome.winner, outcome.line.length], [3, 5]);
});

test('a line mixing two players does not win', () => {
  // 4 players: players 1 and 2 alternate along row 8; players 3 and 4 play scattered points
  const row = ['A8', 'B8', 'C8', 'D8', 'E8', 'F8', 'G8', 'H8', 'I8', 'J8'];
  const p3 = ['B2', 'F3', 'K4', 'N6', 'D12'];
  const p4 = ['H14', 'M13', 'C10', 'L11', 'O1'];
  const moves = [0, 1, 2, 3, 4].flatMap((i) => [point(row[2 * i]), point(row[2 * i + 1]), point(p3[i]), point(p4[i])]);
  for (let count = 1; count <= moves.length; count++) assert.equal(lastOutcome(moves.slice(0, count), 4), null);
});
