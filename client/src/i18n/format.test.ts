import assert from 'node:assert/strict';
import { test } from 'node:test';
import { format, parse, valueNames } from './format.ts';

test('fills in values and leaves other text alone', () => {
  assert.equal(format("Don't move", {}, 'en'), "Don't move");
  assert.equal(format('{player} to move ({color})', { player: 'Bot', color: 'White' }, 'en'), 'Bot to move (White)');
  assert.equal(format("a '{'set'}' of {n}", { n: 3 }, 'en'), 'a {set} of 3');
  assert.equal(format('{missing}', {}, 'en'), '{missing}');
});

test('writes numbers the way the language does, without grouping', () => {
  assert.equal(format('{n}', { n: 1234.5 }, 'en'), '1234.5');
  assert.equal(format('{n}', { n: 1234.5 }, 'th'), '1234.5');
  assert.equal(format('{n}', { n: 1234.5 }, 'de'), '1234,5');
});

test('picks the plural by the rules of each language', () => {
  const en = '{n, plural, =0 {no moves} one {# move} other {# moves}}';
  assert.deepEqual(
    [0, 1, 2].map((n) => format(en, { n }, 'en')),
    ['no moves', '1 move', '2 moves'],
  );
  // Russian goes by the last digits, which "1 or not 1" in code always gets wrong
  const ru = '{n, plural, one {# ход} few {# хода} many {# ходов} other {# хода}}';
  assert.deepEqual(
    [1, 3, 5, 11, 21, 24].map((n) => format(ru, { n }, 'ru')),
    ['1 ход', '3 хода', '5 ходов', '11 ходов', '21 ход', '24 хода'],
  );
  assert.equal(format('{n, plural, one {a} other {# ตา}}', { n: 1 }, 'th'), '1 ตา');
});

test('selects by a word, and nests', () => {
  const message = '{who, select, you {You win} other {{player} wins}} by {n, plural, one {# point} other {# points}}';
  assert.equal(format(message, { who: 'you', player: 'Ann', n: 1 }, 'en'), 'You win by 1 point');
  assert.equal(format(message, { who: 'them', player: 'Ann', n: 2 }, 'en'), 'Ann wins by 2 points');
  assert.deepEqual(valueNames(message), ['n', 'player', 'who']);
});

test('rejects a broken message with its text', () => {
  for (const broken of ['{n', 'a } b', '{n, plural, one {x}}', '{n, date}', '{two words}', '{n, plural, other {x}'])
    assert.throws(() => parse(broken), new RegExp('message: .*'), broken);
});
