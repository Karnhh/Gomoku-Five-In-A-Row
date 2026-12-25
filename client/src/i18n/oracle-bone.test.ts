import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { format, writeNumber } from './format.ts';
import { allLanguages } from './languages.ts';
import { oracleNumber } from './oracle-bone/numbers.ts';
import { assertOwnScript, textsOf } from './testTexts.ts';
import { charactersOf } from './woff2.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const early = textsOf('och-x-early');
const SIGN = /[\u3400-\u9fff]/;

/** A number read back, sign by sign. */
function value(signs: string): number {
  const units = new Map([...'一二三四五六七八九'].map((sign, i) => [sign, i + 1]));
  const places = new Map([...'十百千'].map((sign, i) => [sign, 10 ** (i + 1)]));
  const tens = new Map([...'廿卅卌'].map((sign, i) => [sign, (i + 2) * 10]));
  let [sum, unit] = [0, 0];
  for (const sign of signs) {
    if (units.has(sign)) unit = units.get(sign)!;
    else if (tens.has(sign)) sum += tens.get(sign)!;
    else if (places.has(sign)) [sum, unit] = [sum + (unit || 1) * places.get(sign)!, 0];
    else if (sign === '萬') [sum, unit] = [(sum + unit) * 10_000, 0];
    else throw new Error(sign);
  }
  return sum + unit;
}

test('counts in tens as the diviners did', () => {
  assert.equal(oracleNumber(15), '十五');
  assert.equal(oracleNumber(28), '廿八');
  assert.equal(oracleNumber(225), '二百廿五');
  assert.equal(oracleNumber(1_500), '一千五百');
  assert.equal(oracleNumber(549_946), '五十四萬九千九百卌六');
  assert.equal(oracleNumber(1_600_000_000), '十六萬萬');
  assert.equal(oracleNumber(0), '亡');
  assert.equal(oracleNumber(-59), '亡五十九');
  for (const n of [...Array(12_000).keys(), 160_000, 1_234_567, 99_999_999])
    if (n) assert.equal(value(oracleNumber(n)), n);
});

test('writes what is less than one as parts of ten, a hundred or a thousand', () => {
  assert.equal(oracleNumber(0.5), '十分五');
  assert.equal(oracleNumber(0.45), '百分卌五');
  assert.equal(oracleNumber(1.5), '一又十分五');
  assert.equal(oracleNumber(2.04, 1), '二');
  for (let n = 1; n < 100; n++) {
    const [, whole, part] = oracleNumber(n / 100).match(/^(十|百)分(.+)$/)!;
    assert.equal(value(part) / (whole === '十' ? 10 : 100), n / 100);
  }
});

test('a page in this script writes its numbers so', () => {
  assert.equal(format('{n}', { n: 21 }, 'och-x-early'), '廿一');
  assert.equal(writeNumber(0.5, 'och-x-late', 1), '十分五');
});

test('the dot between two sentences stays on the line of the first', () => {
  for (const [key, text] of early) assert.doesNotMatch(text, /[^\u00a0]·/, key);
});

test('early and late scribes write the same texts', () => {
  assert.deepEqual(textsOf('och-x-late'), early);
});

test('no text is left in letters, except the names and formulas Persian keeps too', () => {
  assertOwnScript(
    early,
    (text) =>
      text
        .replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}]/g, ' ')
        .match(/(?:(?![\u3400-\u9fff])\p{L})+/gu) ?? [],
  );
});

test('both fonts have every sign the site shows, and every sign has its notes', () => {
  const names = allLanguages.filter((l) => l.code.startsWith('och')).map((l) => l.name);
  const numbers = [9_999, ...Array.from({ length: 9 }, (_, i) => (i + 1) * 11_111)].map(oracleNumber);
  const used = new Set([...early.values(), ...names, ...numbers].join(''));
  const signs = [...used].filter((char) => SIGN.test(char));
  const notes = read('../locales/och-x-oracle.md').toString();
  for (const style of ['early', 'late'])
    for (const weight of [400, 700]) {
      const font = charactersOf(read(`./oracle-bone/oracle-bone-${style}-${weight}.woff2`));
      const missing = [...signs, ' ', '\u00a0'].filter((char) => !font.has(char.codePointAt(0)!));
      assert.deepEqual(missing, [], 'draw them in font/signs.py');
    }
  assert.deepEqual(
    signs.filter((sign) => !notes.includes(`| ${sign} `)),
    [],
    'explain them in och-x-oracle.md',
  );
});
