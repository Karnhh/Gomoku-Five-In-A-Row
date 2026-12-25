import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { akkadianNumber, sumerianNumber } from './cuneiform/numbers.ts';
import { format, writeNumber } from './format.ts';
import { assertOwnScript, textsOf } from './testTexts.ts';
import { charactersOf } from './woff2.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const isSign = (char: string) => char >= '\u{12000}' && char <= '\u{1247F}';
const sumerian = textsOf('sux-Xsux');
const akkadian = textsOf('akk-Xsux');
const words = {
  sumerian: read('../locales/sux-Xsux.md').toString(),
  akkadian: read('../locales/akk-Xsux.md').toString(),
};

test('writes numbers up to 60 in tens and ones', () => {
  for (const write of [sumerianNumber, akkadianNumber]) {
    assert.equal(write(1), '𒁹');
    assert.equal(write(15), '𒌋𒐊');
    assert.equal(write(59), '𒐐𒐎');
    assert.equal(write(75), '𒐕𒌋𒐊'); // 60 + 15
    assert.equal(write(0), '𒉡');
    assert.equal(write(-3), '−𒐈');
  }
});

test('goes on in sixties in Sumerian, in hundreds and thousands in Akkadian', () => {
  assert.equal(sumerianNumber(225), '𒐗𒐏𒐊'); // 3 × 60 + 45
  assert.equal(sumerianNumber(10_000), '𒐣𒐡𒐚𒐏'); // 2 × 3600, 4 × 600, 6 × 60, 40
  assert.equal(sumerianNumber(216_000), '𒐲');
  assert.equal(akkadianNumber(225), '𒈫𒈨𒎙𒐊');
  assert.equal(akkadianNumber(1_000), '𒁹𒇷𒅎');
  assert.equal(akkadianNumber(40_000), '𒐏𒇷𒅎');
});

/** What a sign is worth: ones, tens, then the units of 60, 600, 3,600 and 36,000. */
const worth = (sign: string): number => {
  const code = sign.codePointAt(0)!;
  const [ones, tens] = ['𒁹𒈫', '𒌋𒎙𒌍𒐏𒐐'].map((signs) => [...signs].indexOf(sign) + 1);
  if (ones || tens) return ones || tens * 10;
  if (code >= 0x12408 && code <= 0x1240e) return code - 0x12405;
  if (code >= 0x12415 && code <= 0x1241d) return (code - 0x12414) * 60;
  if (code >= 0x1241e && code <= 0x12422) return (code - 0x1241d) * 600;
  const sixties = [...'𒊹𒐣𒐤𒐦𒐧𒐨𒐩𒐪𒐫'].indexOf(sign) + 1;
  return sixties * 3_600 || ([...'𒐬𒐭𒐮𒐰𒐱'].indexOf(sign) + 1) * 36_000;
};
const sum = (signs: string) => [...signs].reduce((total, sign) => total + worth(sign), 0);

test('every number reads back as itself: Sumerian counts in sixties, Akkadian in thousands and hundreds', () => {
  const numbers = [...Array(7_300).keys(), 9_999, 35_999, 36_000, 59_999, 99_999, 215_999].slice(1);
  for (const n of numbers) {
    assert.equal(sum(sumerianNumber(n)), n);
    const [below, above = ''] = akkadianNumber(n).split('𒇷𒅎').reverse();
    const hundreds = (signs: string) => {
      const [rest, count = ''] = signs.split('𒈨').reverse();
      return sum(count) * 100 + sum(rest);
    };
    assert.equal(hundreds(above) * 1_000 + hundreds(below), n);
  }
});

test('writes a fraction as a sum of different parts', () => {
  for (const write of [sumerianNumber, akkadianNumber]) {
    assert.equal(write(0.5), '𒈦');
    assert.equal(write(0.45), '𒅆𒐉𒅅𒅆𒐊𒅅'); // 1/4 + 1/5
    assert.equal(write(12.7), '𒌋𒈫𒈦𒅆𒐊𒅅');
    assert.equal(write(2.04, 1), '𒈫');
  }
});

test('a page in cuneiform writes its numbers in cuneiform', () => {
  assert.equal(format('{n}', { n: 21 }, 'sux-Xsux'), '𒎙𒁹');
  assert.equal(writeNumber(100, 'akk-Xsux'), '𒁹𒈨');
  assert.equal(writeNumber(100, 'sux-Xsux'), '𒐕𒐏');
});

test('the font has every sign the site shows', () => {
  const some = [9_999_999, ...Array.from({ length: 9 }, (_, i) => (i + 1) * 11_111)];
  const numbers = [...some, ...Array.from({ length: 700 }, (_, i) => i)].flatMap((n) => [
    sumerianNumber(n),
    akkadianNumber(n),
  ]);
  const names = read('./languages.ts').toString();
  const shown = [...sumerian.values(), ...akkadian.values(), ...numbers, names, ...Object.values(words)].join('');
  const font = charactersOf(read('./cuneiform/noto-sans-cuneiform.woff2'));
  assert.ok(font.has(0x20), 'the space sets the height of a line');
  const missing = [...new Set(shown)].filter((char) => isSign(char) && !font.has(char.codePointAt(0)!));
  assert.deepEqual(missing, [], 'add them as locales/README.md says');
});

/** What is left of a text without its values, its choices and its markup. */
const plain = (text: string) => text.replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}]/g, ' ');
/** The groups of signs in a text. */
const groups = (text: string) => plain(text).match(/[\u{12000}-\u{1247F}]+/gu) ?? [];
/** A number, which may have an ending. */
const number = /^[𒁹𒈫𒌋𒎙𒌍𒈦𒑚𒅆𒅅𒉡𒇷𒅎𒈨𒊹\u{12400}-\u{1246F}]+/u;

test('every word of Sumerian is explained in the word list', () => {
  const parts = words.sumerian
    .split('\n')
    .map((line) => line.split('|')[1]?.trim() ?? '')
    .filter((signs) => [...signs].some(isSign));
  const known = new RegExp(`^(?:${parts.join('|')})+$`, 'u'); // a word with what stands before and after it
  for (const [key, text] of sumerian)
    for (const group of groups(text)) {
      const rest = group.replace(number, '');
      assert.ok(!rest || known.test(rest) || known.test(group), `${key}: ${group}`);
    }
});

test('every word of Akkadian is explained in the word list', () => {
  const listed = new Set(words.akkadian.match(/[\u{12000}-\u{1247F}]+/gu));
  for (const [key, text] of akkadian)
    for (const group of groups(text)) assert.ok(listed.has(group) || !group.replace(number, ''), `${key}: ${group}`);
});

test('no text is left in letters, except the names and formulas Persian keeps too', () => {
  for (const texts of [sumerian, akkadian])
    assertOwnScript(
      texts,
      (text) =>
        plain(text)
          .replace(/[\u{12000}-\u{1247F}]/gu, ' ')
          .match(/\p{L}+/gu) ?? [],
    );
});
