import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOT_DIFFICULTIES, chooseBotMove } from './botDifficulty.ts';

const ranked = [112, 113, 97, 127, 111, 140].map((cell) => ({ cell }));

test('each difficulty assigns the requested weights to the top five recommendations', () => {
  const expected = [
    [20, 20, 20, 20, 20],
    [35, 25, 15, 15, 10],
    [60, 20, 10, 10, 0],
    [90, 7, 3, 0, 0],
    [100, 0, 0, 0, 0],
  ];
  for (const [index, level] of BOT_DIFFICULTIES.entries()) {
    const picked = Array.from({ length: 100 }, (_, i) => chooseBotMove(ranked, level, () => (i + 0.5) / 100));
    assert.ok(picked.every((cell) => ranked.slice(0, 5).some((move) => move.cell === cell)));
    assert.deepEqual(
      ranked.slice(0, 5).map(({ cell }) => picked.filter((move) => move === cell).length),
      expected[index],
    );
  }
});

test('an opening with one candidate always opens there, and a short list uses only its own weights', () => {
  for (const level of BOT_DIFFICULTIES) {
    assert.equal(
      chooseBotMove(ranked.slice(0, 1), level, () => 0.99),
      112,
    );
  }
  assert.equal(
    chooseBotMove(ranked.slice(0, 2), 'easy', () => 0.58),
    112,
  );
  assert.equal(
    chooseBotMove(ranked.slice(0, 2), 'easy', () => 0.59),
    113,
  );
  assert.equal(chooseBotMove([], 'easy'), null);
  // no number is too large for a move
  for (const level of BOT_DIFFICULTIES) assert.ok(chooseBotMove(ranked, level, () => 1));
});
