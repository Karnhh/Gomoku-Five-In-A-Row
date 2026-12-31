import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_CELLS, BLACK, CELLS, EMPTY, WHITE, isFull } from '@gomoku/shared/rules';
import { Dice } from '@gomoku/shared/testDice';
import { point } from '@gomoku/shared/testPoint';
import { analyzeLink, countStones } from '../data/positions.ts';
import { afterLine, edited, emptyPosition, played, positionInLink, samplePosition } from './position.ts';
import type { Brush, Position } from './position.ts';

test('a link brings the same position back, whoever is to move', () => {
  for (const position of [emptyPosition(), samplePosition(), { ...samplePosition(), turn: WHITE } as Position]) {
    const link = analyzeLink(position.board, position.turn);
    assert.deepEqual(positionInLink(new URLSearchParams(link.split('?')[1])), position);
  }
});

test('a link that makes no sense opens an empty board, one with a single color that color', () => {
  assert.deepEqual(positionInLink(new URLSearchParams('t=2')), emptyPosition());
  assert.deepEqual(countStones(positionInLink(new URLSearchParams('b=Z99.%00.<i>&w=&t=7')).board), {
    black: 0,
    white: 0,
  });
  assert.equal(positionInLink(new URLSearchParams('w=H8&t=2')).board[point('H8')], WHITE);
  assert.equal(positionInLink(new URLSearchParams('b=H8')).turn, BLACK);
});

test('no stone goes onto another one, or after the end of the game', () => {
  const start = samplePosition();
  assert.equal(played(start, point('H8')), null);
  const won = afterLine(emptyPosition(), ['H8', 'H7', 'I8', 'I7', 'J8', 'J7', 'K8', 'K7', 'L8'].map(point));
  assert.equal(won.last, point('L8'));
  assert.equal(played(won, point('A1')), null);
  const full = { ...emptyPosition(), board: ALL_CELLS.map((cell) => (Math.floor(cell / 2) % 2 ? BLACK : WHITE)) };
  assert.equal(isFull(full.board), true);
  assert.equal(played(full, 0), null);
});

test('any edits at random keep a board of three kinds of points and the turn of the smaller side', () => {
  const dice = new Dice(1231);
  const brushes: readonly Brush[] = ['auto', BLACK, WHITE, EMPTY];
  let position: Position = { ...emptyPosition(), suspects: [0, 1, 2, 112] };
  for (let step = 0; step < 3000; step += 1) {
    const [cell, brush] = [dice.roll(CELLS), dice.pick(brushes)];
    const before = position.board[cell];
    const next = edited(position, cell, brush);
    if (!next) {
      assert.equal(before, EMPTY);
      assert.ok(brush === EMPTY || brush === 'auto');
      continue;
    }
    assert.notEqual(next.board[cell], before);
    assert.ok(!next.suspects.includes(cell), 'an edited point has been checked');
    assert.equal(position.board[cell], before, 'the old position stays as it was, for undo');
    const { black, white } = countStones(next.board);
    assert.equal(next.turn, black <= white ? BLACK : WHITE);
    position = next;
  }
});
