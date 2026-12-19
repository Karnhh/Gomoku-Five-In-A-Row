// Unit tests for keepTogether() in text.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepTogether, plainSpaces } from './text.ts';

const N = '\u00a0';

test('a board size stays whole', () => {
  assert.equal(keepTogether('a 15 × 15 board'), `a${N}15${N}×${N}15 board`);
  assert.equal(keepTogether('กระดาน 15 × 15 ใคร'), `กระดาน${N}15${N}×${N}15 ใคร`);
});

test('a number keeps the word it counts', () => {
  assert.equal(keepTogether('ได้ 5 ตัวก่อนชนะ'), `ได้${N}5${N}ตัวก่อนชนะ`);
  assert.equal(keepTogether('Done in 1.0 s'), `Done in 1.0${N}s`);
  assert.equal(keepTogether('คิดเสร็จใน 1.0 วินาที'), `คิดเสร็จใน 1.0${N}วินาที`);
  assert.equal(keepTogether('8 players'), `8${N}players`);
  assert.equal(keepTogether('Player 8'), `Player${N}8`);
});

test('text without numbers, long numbers and times are left alone', () => {
  assert.equal(keepTogether('Line up five in any direction to win.'), 'Line up five in any direction to win.');
  assert.equal(keepTogether('year 2026 now'), 'year 2026 now');
  assert.equal(keepTogether('15 ใครเรียงได้'), '15 ใครเรียงได้');
  assert.equal(keepTogether('at 10:30 today'), 'at 10:30 today');
  assert.equal(keepTogether('1. Getting around'), '1. Getting around');
});

test('plainSpaces undoes it for search', () => {
  assert.equal(plainSpaces(keepTogether('Player 8 wins')), 'Player 8 wins');
});

test('the goal stays in one piece', () => {
  assert.equal(keepTogether('First to five in a row wins.'), `First to five${N}in${N}a${N}row wins.`);
  assert.equal(keepTogether('Line up 5 in a row'), `Line up${N}5${N}in${N}a${N}row`);
});
