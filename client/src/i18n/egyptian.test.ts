import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { egyptianNumber } from './egyptian/numbers.ts';
import { format, writeNumber } from './format.ts';
import { assertOwnScript, textsOf } from './testTexts.ts';
import { charactersOf } from './woff2.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const isSign = (char: string) => char >= '\u{13000}' && char <= '\u{1342F}';
const words = read('../locales/egy-Egyp.md').toString();
const texts = textsOf('egy-Egyp');

test('writes numbers with a sign for each power of ten', () => {
  assert.equal(egyptianNumber(1), '𓏺');
  assert.equal(egyptianNumber(15), '𓎆𓏾');
  assert.equal(egyptianNumber(225), '𓍣𓎇𓏾');
  assert.equal(egyptianNumber(200_000), '𓆐𓆐');
  assert.equal(egyptianNumber(1_000_000), '𓁨');
  assert.equal(egyptianNumber(1_600_000_000), '𓁨\u00a0𓆼𓍧');
  assert.equal(egyptianNumber(0), '𓄤');
  assert.equal(egyptianNumber(-3), '−𓏼');
  const worth = new Map<string, number>(); // the nine signs of each power of ten that has them
  for (const ten of [1, 10, 100, 1_000, 10_000])
    for (let i = 1; i < 10; i++)
      if ([...egyptianNumber(ten * i)].length === 1) worth.set(egyptianNumber(ten * i), ten * i);
  for (let n = 1; n < 11_000; n++)
    assert.equal(
      [...egyptianNumber(n)].reduce((sum, sign) => sum + worth.get(sign)!, 0),
      n,
    );
});

test('writes a fraction as a sum of different parts', () => {
  assert.equal(egyptianNumber(0.5), '𓐛');
  assert.equal(egyptianNumber(0.3), '𓂋𓏾𓂋𓎆'); // 1/5 + 1/10
  assert.equal(egyptianNumber(0.45), '𓂋𓏽𓂋𓏾'); // 1/4 + 1/5
  assert.equal(egyptianNumber(12.7), '𓎆𓏻𓐛𓂋𓏾');
  assert.equal(egyptianNumber(2.04, 1), '𓏻');
  const read = (text: string) => {
    const value = (signs: string) =>
      [...signs].reduce(
        (sum, sign) =>
          sum + (Array.from({ length: 999 }, (_, n) => n + 1).find((n) => egyptianNumber(n) === sign) ?? 0),
        0,
      );
    const [whole, ...parts] = text.replaceAll('𓐛', '𓂋𓏻').split('𓂋');
    return value(whole) + parts.reduce((sum, part) => sum + 1 / value(part), 0);
  };
  for (let hundredths = 1; hundredths < 100; hundredths++) {
    const written = read(egyptianNumber(hundredths / 100));
    assert.ok(Math.abs(written - hundredths / 100) <= 0.0501, `${hundredths / 100} reads ${written}`);
  }
});

test('a page in Egyptian writes its numbers in hieroglyphs', () => {
  assert.equal(format('{n}', { n: 21 }, 'egy-Egyp'), '𓎇𓏺');
  assert.equal(writeNumber(1.5, 'egy-Egyp', 1), '𓏺𓐛');
  assert.equal(writeNumber(1.5, 'th', 2), '1.50');
});

test('the font has every sign the site shows', () => {
  const numbers = [9_999_999, ...Array.from({ length: 9 }, (_, i) => (i + 1) * 11_111)].map(egyptianNumber);
  const name = read('./languages.ts').toString();
  const used = new Set([...texts.values(), ...numbers, name, words].join('').match(/\P{ASCII}/gu));
  const font = charactersOf(read('./egyptian/noto-sans-egyptian-hieroglyphs.woff2'));
  assert.ok(font.has(0x20), 'the space sets the height of a line');
  const missing = [...used].filter((char) => isSign(char) && !font.has(char.codePointAt(0)!));
  assert.deepEqual(missing, [], 'add them as locales/README.md says');
});

test('no word or sign of the font shows a naked body', () => {
  const unwanted = [0x130b8, 0x130b9, 0x130ba]; // Gardiner D52, D52A and D53
  for (const [key, text] of texts) assert.ok(![...text].some((char) => unwanted.includes(char.codePointAt(0)!)), key);
  const font = charactersOf(read('./egyptian/noto-sans-egyptian-hieroglyphs.woff2'));
  assert.ok(!unwanted.some((sign) => font.has(sign)));
});

/** What is left of a text without its values, its choices and its markup. */
const plain = (text: string) =>
  text.replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}()“”:#]/g, ' ');

test('every word is explained in the word list', () => {
  const listed = new Set(words.split('\n').map((line) => line.split('|')[1]?.trim()));
  // Endings are listed as words of their own: "your", "his", "our", and the strokes of a plural.
  const ending = /(?:𓀀|𓎡|𓆑|𓋴𓈖𓏥|𓍿𓈖𓏥|𓋴|𓈖𓏥|𓏏𓅱|𓏥)$/u;
  const known = (word: string): boolean => listed.has(word) || (ending.test(word) && known(word.replace(ending, '')));
  const number =
    /^[𓂋𓐛𓄤𓁨𓆐\u{130AD}-\u{130B5}\u{131BC}-\u{131C4}\u{13362}-\u{1336A}\u{13386}-\u{1338E}\u{133FA}-\u{13402}]+$/u;
  for (const [key, text] of texts)
    for (const word of plain(text).split(/\s+/))
      if ([...word].some(isSign) && !number.test(word)) assert.ok(known(word), `${key}: ${word}`);
});

test('no text is left in letters, except the names and formulas Persian keeps too', () => {
  assertOwnScript(
    texts,
    (text) =>
      plain(text)
        .replace(/[\u{13000}-\u{1342F}]/gu, ' ')
        .match(/\p{L}+/gu) ?? [],
  );
});
