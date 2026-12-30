// Unit tests for the 3–8 player paranoid search in multi.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CENTER, emptyBoard } from '@gomoku/shared/rules';
import { WIN_THRESHOLD } from './engine.ts';
import { MultiPosition, searchMulti } from './multi.ts';
import { point } from '@gomoku/shared/testPoint';

const fixed = { timeMs: Infinity };

/** Board from { player: 'H8 I9 …' }. */
function setup(stones: Record<number, string>): number[] {
  const b = emptyBoard();
  for (const [player, labels] of Object.entries(stones)) {
    for (const label of labels.split(' ')) b[point(label)] = Number(player);
  }
  return b;
}

test('empty board: the centre', () => {
  assert.equal(searchMulti(emptyBoard(), { players: 4, turn: 1 }, { ...fixed, maxDepth: 2 }).best, CENTER);
});

test('make/unmake restores the position, and the turn wraps round n players', () => {
  const pos = new MultiPosition(setup({ 1: 'H8', 2: 'I9', 3: 'G7', 4: 'J10' }), { players: 4, turn: 1 });
  const before = [...pos.total, ...pos.counts.flatMap((counts) => [...counts]), ...pos.near];
  const value = pos.evaluateFor(1);
  for (const cell of pos.candidates(10)) {
    pos.make(cell);
    assert.equal(pos.side, 2);
    pos.unmake(cell);
  }
  pos.make(point('A1'));
  pos.make(point('A3'));
  pos.make(point('A5'));
  pos.make(point('A7'));
  assert.equal(pos.side, 1);
  for (const cell of [point('A7'), point('A5'), point('A3'), point('A1')]) pos.unmake(cell);
  assert.equal(pos.evaluateFor(1), value);
  assert.deepEqual([...pos.total, ...pos.counts.flatMap((counts) => [...counts]), ...pos.near], before);
});

test('a window shared by two players counts for nobody', () => {
  const pos = new MultiPosition(setup({ 1: 'D8 E8 F8 G8', 2: 'H8' }), { players: 3, turn: 1 });
  const { score } = pos.lineScores();
  const alone = new MultiPosition(setup({ 1: 'D8 E8 F8 G8' }), { players: 3, turn: 1 }).lineScores().score;
  assert.ok(score[1] < alone[1]);
});

test('takes its own five', () => {
  const b = setup({ 2: 'E8 F8 G8 H8', 1: 'E9 F9 G9 A1', 3: 'E10 F10 G10' });
  const result = searchMulti(b, { players: 3, turn: 2 }, { ...fixed, maxDepth: 3 });
  assert.ok([point('D8'), point('I8')].includes(result.best));
  assert.ok(result.score >= WIN_THRESHOLD);
});

test("blocks the next player's five", () => {
  // player 2 moves next with four (D8 is taken by player 3, so I8 is the only point)
  const b = setup({ 2: 'E8 F8 G8 H8', 3: 'D8 A1 A2', 1: 'K3 L4 M5' });
  const result = searchMulti(b, { players: 3, turn: 1 }, { ...fixed, maxDepth: 3 });
  assert.equal(result.best, point('I8'));
});

test('blocks a five from a player further round the table (the players between will not help)', () => {
  // 4 players, player 1 to move; player 3 has the four, players 2 and 4 are elsewhere
  const b = setup({ 3: 'E8 F8 G8 H8', 4: 'D8 A1 A2', 2: 'B14 C14', 1: 'K3 L4 M5' });
  const result = searchMulti(b, { players: 4, turn: 1 }, { ...fixed, maxDepth: 3 });
  assert.equal(result.best, point('I8'));
});

test('its own five comes before blocking', () => {
  const b = setup({ 1: 'B2 B3 B4 B5', 2: 'E8 F8 G8 H8', 3: 'D8 B1' });
  const result = searchMulti(b, { players: 3, turn: 1 }, { ...fixed, maxDepth: 3 });
  assert.equal(result.best, point('B6'));
});

test('8 players on a busy board: an answer within the time limit', () => {
  const b = setup({
    1: 'H8 J6',
    2: 'I9 K5',
    3: 'G7 L9',
    4: 'J10 F6',
    5: 'H10 G9',
    6: 'I7 K8',
    7: 'G10 J8',
    8: 'F8 H6',
  });
  const t0 = performance.now();
  const result = searchMulti(b, { players: 8, turn: 1 }, { timeMs: 300 });
  assert.ok(result.depth >= 1 && result.moves.length > 0);
  assert.ok(performance.now() - t0 < 1500);
});

test('players who left take no turns, and their lines no longer threaten anyone', () => {
  // player 3 left holding four in a row; player 1 to move in a 4-player game
  const b = setup({ 3: 'E8 F8 G8 H8', 1: 'K3 L4', 2: 'B14', 4: 'N2' });
  const pos = new MultiPosition(b, { players: 4, turn: 2, out: [3] });
  pos.make(point('A1'));
  assert.equal(pos.side, 4); // 3 is skipped
  pos.unmake(point('A1'));
  assert.equal(pos.side, 2);
  assert.equal(pos.lineScores().fours[3].size, 0);
  // with player 3 still in the game, player 1 must block; without, it need not
  assert.ok(
    [point('D8'), point('I8')].includes(searchMulti(b, { players: 4, turn: 1 }, { ...fixed, maxDepth: 2 }).best),
  );
  const result = searchMulti(b, { players: 4, turn: 1, out: [3] }, { ...fixed, maxDepth: 2 });
  assert.ok(result.score > -10_000, `score ${result.score}`);
});

test('a four held by someone further round the table is seen even when the search is shallow', () => {
  // 8 players, player 1 to move; player 6 has a four (D8 is taken, so I8 is the only point).
  // Player 1 is tempted by an open three of its own (B5 B6 B7). At depth 1 player 6 never moves
  // inside the tree: only the turn-order rule in Eval sees that player 6 wins before player 1 moves again.
  const b = setup({ 6: 'E8 F8 G8 H8', 7: 'D8', 1: 'K3 B5 B6 B7', 2: 'B14', 3: 'N2', 4: 'A10', 5: 'C3', 8: 'M13' });
  const result = searchMulti(b, { players: 8, turn: 1 }, { ...fixed, maxDepth: 1 });
  assert.equal(result.best, point('I8'));
});

test('two fours that need different blocking points cannot both be stopped', () => {
  const b = setup({ 2: 'E8 F8 G8 H8 A1', 3: 'E12 F12 G12 H12 A3', 4: 'D8 D12', 1: 'N2 N4' });
  const pos = new MultiPosition(b, { players: 4, turn: 1 });
  assert.ok(pos.evaluateFor(1) < -30_000);
});

test('an open four wins only if more points are open than opponents moving first can block', () => {
  // player 1 has an open four (D8 and I8 both free)
  const b = setup({ 1: 'E8 F8 G8 H8', 2: 'A1', 3: 'A3' });
  // player 3 moves next, then player 1: one blocker, two points: player 1 wins
  assert.ok(new MultiPosition(b, { players: 3, turn: 3 }).evaluateFor(1) >= 40_000);
  // player 2 moves next: players 2 and 3 block both points first
  assert.ok(new MultiPosition(b, { players: 3, turn: 2 }).evaluateFor(1) < 40_000);
});
