// Unit tests for the 3–8 player rules in multi.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLabel } from './rules.ts';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  boardFromMovesN,
  nextPlayer,
  playerOfMove,
  replay,
  validPlayerCount,
} from './multi.ts';

const L = (s: string) => parseLabel(s)!;

test('players take turns 1…n and wrap round', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((i) => playerOfMove(i, 4)),
    [1, 2, 3, 4, 1, 2],
  );
  assert.equal(nextPlayer(4, 4), 1);
  assert.equal(nextPlayer(3, 8), 4);
});

test('3 to 8 players are allowed', () => {
  assert.equal(MIN_PLAYERS, 3);
  assert.equal(MAX_PLAYERS, 8);
  assert.ok(validPlayerCount(3) && validPlayerCount(8));
  assert.ok(!validPlayerCount(2) && !validPlayerCount(9) && !validPlayerCount(4.5));
});

test('the board stores each stone as its player number', () => {
  const b = boardFromMovesN([L('H8'), L('H9'), L('H10'), L('H11'), L('H12')], 5);
  assert.deepEqual([b[L('H8')], b[L('H9')], b[L('H10')], b[L('H11')], b[L('H12')]], [1, 2, 3, 4, 5]);
});

test('five stones of one player win, whichever player it is', () => {
  // 3 players; player 3 plays A1…E1 while players 1 and 2 play scattered points
  const p1 = ['H8', 'K12', 'C14', 'N3', 'F11'];
  const p2 = ['J4', 'B6', 'M9', 'E13', 'L2'];
  const p3 = ['A1', 'B1', 'C1', 'D1', 'E1'];
  const moves = p3.flatMap((c, i) => [L(p1[i]), L(p2[i]), L(c)]);
  const r = replay(moves, 3);
  assert.deepEqual(r.outcome && r.outcome.kind === 'five' ? [r.outcome.winner, r.outcome.line.length] : null, [3, 5]);
  assert.equal(r.turn, 1);
});

test('a line mixing two players does not win', () => {
  // 4 players: players 1 and 2 alternate along row 8; players 3 and 4 play scattered points
  const row = ['A8', 'B8', 'C8', 'D8', 'E8', 'F8', 'G8', 'H8', 'I8', 'J8'];
  const p3 = ['B2', 'F3', 'K4', 'N6', 'D12'];
  const p4 = ['H14', 'M13', 'C10', 'L11', 'O1'];
  const moves = [0, 1, 2, 3, 4].flatMap((i) => [L(row[2 * i]), L(row[2 * i + 1]), L(p3[i]), L(p4[i])]);
  const r = replay(moves, 4);
  assert.equal(r.outcome, null);
  assert.equal(r.turn, 1);
});

test('playing on a taken point is refused', () => {
  assert.throws(() => replay([L('H8'), L('H8')], 3));
});
