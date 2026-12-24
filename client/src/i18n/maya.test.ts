import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { format, writeNumber } from './format.ts';
import { mayaNumber } from './maya/numbers.ts';
import { signOf, spell, syllables, toGlyphs } from './maya/spelling.ts';
import { fileInGlyphs } from './maya/write.ts';
import { assertOwnScript, textsOf } from './testTexts.ts';
import { charactersOf } from './woff2.ts';

const locales = new URL('../locales/', import.meta.url);
const reading = new Map(syllables);
/** Glyphs as syllables: "ba-xa-la". */
const read = (glyphs: string) =>
  glyphs.replace(/[\ue100-\ue15e]+/g, (word) => [...word].map((sign) => reading.get(sign)).join('-'));

test('counts in twenties, with a sign for each place', () => {
  assert.equal(mayaNumber(0), '𝋠');
  assert.equal(mayaNumber(19), '𝋳');
  assert.equal(mayaNumber(20), '𝋡𝋠');
  assert.equal(mayaNumber(225), '𝋫𝋥'); // 11 × 20 + 5
  assert.equal(mayaNumber(8_000), '𝋡𝋠𝋠𝋠');
  assert.equal(mayaNumber(-3), '−𝋣');
});

test('writes what is less than one in twentieths', () => {
  assert.equal(mayaNumber(0.5), '𝋠.𝋪');
  assert.equal(mayaNumber(0.45), '𝋠.𝋩');
  assert.equal(mayaNumber(0.01), '𝋠.𝋠𝋤'); // 4/400
  assert.equal(mayaNumber(2.04, 1), '𝋢');
  for (let hundredths = 0; hundredths < 100; hundredths++) {
    const places = [...mayaNumber(hundredths / 100)].slice(2).map((sign) => sign.codePointAt(0)! - 0x1d2e0);
    const value = (places[0] ?? 0) / 20 + (places[1] ?? 0) / 400;
    assert.ok(Math.abs(value - hundredths / 100) < 1e-9, `${hundredths / 100}`);
  }
});

test('a page in glyphs writes its numbers in Maya digits', () => {
  assert.equal(format('{n}', { n: 21 }, 'yua-Maya'), '𝋡𝋡');
  assert.equal(writeNumber(1.5, 'yua-Maya', 1), '𝋡.𝋪');
});

test('spells a word by its syllables', () => {
  for (const [word, signs] of [
    ['tuunich', 'tu-ni-chi'],
    ['báaxal', 'ba-xa-la'],
    ['mayakche’', 'ma-ya-ka-che-e'],
    ['t’o’ol', 't’o-o-lo'],
    ['ti’its’', 'ti-i-ts’i'],
    ['p’iis', 'pi-si'],
    ['internet', 'i-ni-te-le-ne-te'],
  ])
    assert.equal(read(spell(word)), signs);
});

test('keeps names, formulas and values, and ends a sentence with a dot in the middle', () => {
  const glyphs = toGlyphs('¿Tu’ux JSONi’? {n} p’éel, O(bᵐ) 15.', new Set(['JSON']));
  assert.equal(read(glyphs), 'tu-u-xu JSONi-i · {n} pe-le, O(bᵐ) 𝋯');
});

test('the texts in glyphs are those of Yucatec Maya', () => {
  const texts = (path: string) => JSON.parse(readFileSync(new URL(path, locales), 'utf8'));
  for (const file of readdirSync(new URL('yua/', locales)))
    assert.deepEqual(
      texts(`yua-Maya/${file}`),
      fileInGlyphs(texts(`yua/${file}`), texts(`fa/${file}`)),
      `${file}: run client/src/i18n/maya/write.ts`,
    );
});

test('no text is left in letters, except the names and formulas Persian keeps too', () => {
  assertOwnScript(
    textsOf('yua-Maya'),
    (text) =>
      text.replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}]/g, ' ').match(/\p{L}+/gu) ?? [],
  );
});

test('both weights of the font have every sign and digit, and the list explains them', () => {
  const list = readFileSync(new URL('yua-Maya.md', locales), 'utf8');
  const digits = Array.from({ length: 20 }, (_, n) => mayaNumber(n));
  for (const weight of [400, 700]) {
    const font = charactersOf(readFileSync(new URL(`./maya/maya-blocks-${weight}.woff2`, import.meta.url)));
    for (const sign of [' ', '\u00a0', ...reading.keys(), ...digits]) assert.ok(font.has(sign.codePointAt(0)!), sign);
  }
  assert.equal(signOf('y', 'u'), '\ue15e');
  for (const [, syllable] of syllables) assert.match(list, new RegExp(`\\| ${syllable} +\\|`), syllable);
});
