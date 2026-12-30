import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WIN_THRESHOLD } from '@gomoku/ai/game-playing';
import { fmtScore } from './fmtScore.ts';

test('scores are short, with a sign, and forced results are words', () => {
  const written = [0, 1, -1, 9999, 10_000, -12_345, WIN_THRESHOLD, -WIN_THRESHOLD].map((score) => fmtScore(score));
  assert.deepEqual(written, ['0', '+1', '−1', '+9999', '+10k', '−12k', 'WIN', 'LOSS']);
  const t = ((key: string) => key) as Parameters<typeof fmtScore>[1];
  assert.deepEqual([fmtScore(WIN_THRESHOLD, t), fmtScore(-WIN_THRESHOLD, t)], ['analyze.win', 'analyze.loss']);
});
