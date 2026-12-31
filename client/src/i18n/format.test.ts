import assert from 'node:assert/strict';
import { test } from 'node:test';
import { format, formatParts, writeList, writeNumber } from './format.ts';
import { parse, valueNames } from './messageParser.ts';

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
    [0, 1, 2].map((count) => format(en, { n: count }, 'en')),
    ['no moves', '1 move', '2 moves'],
  );
  // Safari has no rule for the dual of Sanskrit
  const sa = '{n, plural, one {# गुटिका} two {# गुटिके} other {# गुटिकाः}}';
  assert.deepEqual(
    [1, 2, 3].map((count) => format(sa, { n: count }, 'sa')),
    ['१ गुटिका', '२ गुटिके', '३ गुटिकाः'],
  );
  // Russian goes by the last digits, which "1 or not 1" in code always gets wrong
  const ru = '{n, plural, one {# ход} few {# хода} many {# ходов} other {# хода}}';
  assert.deepEqual(
    [1, 3, 5, 11, 21, 24].map((count) => format(ru, { n: count }, 'ru')),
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

test('puts bold words and page elements wherever the sentence has them', () => {
  const link = { to: '/play' };
  const parts = (message: string, lang: string) =>
    formatParts<unknown>(message, { page: link, n: 3 }, lang, (inside) => ({ bold: inside }));
  assert.deepEqual(parts('Press {page} <b>{n} times</b> now', 'en'), [
    'Press ',
    link,
    ' ',
    { bold: ['3 times'] },
    ' now',
  ]);
  // Japanese and Turkish put the verb last, so the button comes first
  assert.deepEqual(parts('{page}を<b>{n}回</b>押します', 'ja'), [link, 'を', { bold: ['3回'] }, '押します']);
  assert.deepEqual(parts('{page} düğmesine {n} kez basın', 'tr'), [link, ' düğmesine 3 kez basın']);
  assert.equal(format('<b>Clock</b> 3 < 5', {}, 'en'), 'Clock 3 < 5');
});

test('a language no browser knows gets English numbers, not those of the visitor', () => {
  assert.equal(writeNumber(1234.5, 'qaa'), '1,234.5');
  assert.equal(format('{n, plural, one {# move} other {# moves}}', { n: 1.5 }, 'qaa'), '1.5 moves');
});

test('braille writes a number with the first ten letters behind a sign', () => {
  assert.equal(writeNumber(12345.6, 'en-Brai'), '⠼⠁⠃⠂⠉⠙⠑⠲⠋');
  assert.equal(writeNumber(12345.6, 'th-Brai'), '⠼⠁⠃⠄⠉⠙⠑⠨⠋');
  assert.equal(writeNumber(-0.5, 'en-Brai', 2), '⠤⠼⠚⠲⠑⠚');
  assert.equal(format('{n} ⠍⠕⠧⠑⠎', { n: 7 }, 'en-Brai'), '⠼⠛ ⠍⠕⠧⠑⠎');
});

test('rejects a broken message with its text', () => {
  for (const broken of [
    '{n',
    'a } b',
    '{n, plural, one {x}}',
    '{n, date}',
    '{n, plural, one {a} one {b} other {c}}',
    '{two words}',
    '{n, plural, other {x}',
    '<b>x',
    'x</b>',
    '<i>x</i>',
  ]) {
    assert.throws(() => parse(broken), new RegExp('message: .*'), broken);
  }
});

test('a list has the comma of its script', () => {
  const lists = ['pl', 'fa', 'ja', 'ti', 'got-Runr'].map((lang) => writeList(['2', '3'], lang));
  assert.deepEqual(lists, ['2, 3', '2، 3', '2、3', '2፣ 3', '2᛫ 3']);
});
