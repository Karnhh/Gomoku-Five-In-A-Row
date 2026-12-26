import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withoutMarks } from './samoan/marks.ts';
import { toArabic, toLatin } from './tamazight/spelling.ts';
import { assertOwnScript, namesOf, textsOf } from './testTexts.ts';
import { readTexts } from './textFiles.ts';
import { charactersOf } from './woff2.ts';
import { inSpelling, SPELLED } from './writeSpellings.ts';

test('takes the marks off Samoan, and nothing else', () => {
  assert.equal(
    withoutMarks('O le taʻaloga a Sāmoa, ʻĀiga: {n} × 10⁵ “ʻōʻō”'),
    'O le taaloga a Samoa, Aiga: {n} × 10⁵ “oo”',
  );
  assert.equal(withoutMarks('José, naïve'), 'José, naïve');
});

test('spells Tamazight in Latin letters, with capitals where a sentence starts', () => {
  assert.equal(toLatin('ⴰⵣⵓⵍ, ⵉⵥⵕⴰⵏ ⴰⴽⴽⵯ. ⵓⵔⴰⵔ {n} ⴷ “ⴰⵙⵍⴰⴹ”!'), 'Azul, iẓṛan akkʷ. Urar {n} d “Aslaḍ”!');
  assert.equal(toLatin('ⵙⵎⵎⵓⵙ ⴳ ⵓⵣⵔⵉⵔⵉⴳ', 'five in a row'), 'smmus g uzririg');
  assert.equal(toLatin('<b>α</b> ⵉⴳⴰ “ⵉⵜⵜⵓⴱⴱⴰⵢ”', 'α, “cut”'), '<b>α</b> iga “ittubbay”');
  assert.equal(toLatin(' ⵎⴽ. gemini-3', ' If. gemini-3'), ' Mk. gemini-3');
  assert.equal(toLatin('{you, select, yes {ⵜⵔⵏⵉⴷ} other {ⵉⵔⵏⴰ}}'), '{you, select, yes {trnid} other {irna}}');
  assert.equal(
    toLatin('{n, plural, =2 {ⵙⵉⵏ} other {ⵓⴳⴳⴰⵔ}}', '{n, plural, =2 {Two} other {More}}'),
    '{n, plural, =2 {Sin} other {Uggar}}',
  );
});

test('spells Tamazight in Arabic letters, with a mark on doubled ones, and leaves calculations as they are', () => {
  assert.equal(toArabic('ⴰⵣⵓⵍ, ⵉⵥⵕⴰⵏ ⴰⴽⴽⵯ; ⵓⵔ ⵢⵓⴼⵉ?'), 'أزول، إڞران أكّ؛ أور يوفي؟');
  assert.equal(toArabic('{n, plural, =1 {ⵢⴰⵏ} other {# ⵏ ⵉⵥⵕⴰⵏ}} →'), '{n, plural, =1 {يان} other {# ن إڞران}} ←');
  assert.equal(toArabic('ⴰⴽⵓⴷ O(b^(m/2)), 3² = 9'), 'أكود \u2066O(b^(m/2))\u2069، \u20663² = 9\u2069');
  assert.equal(
    toArabic('15 × 15. 1,4 × 10¹⁰, 10⁴ = 10\u00a0000.'),
    '\u206615 × 15\u2069. \u20661,4 × 10¹⁰\u2069، \u206610⁴ = 10\u00a0000\u2069.',
  );
});

for (const [lang, sign] of [
  ['zgh-Tfng', /[\u2d30-\u2d7f]+/g],
  ['zgh-Arab', /[\p{Script=Arabic}\p{M}]+/gu],
] as const)
  test(`${lang}: no text is left in Latin letters, except the names and formulas Persian keeps too`, () => {
    assertOwnScript(textsOf(lang), sign, 'AI', 's', 'ms');
    for (const [code, name] of namesOf(lang)) assert.match(name.replace(sign, ''), /^[ (),،]*$/, code);
  });

test('the formulas of the Tamazight texts are those of the English ones', () => {
  const formulas = (text: string) =>
    text.match(/O\([^\p{Script=Arabic}\s]*\)|\S+\(.\)|\S+[ᵐₙ]/gu)?.map((f) => f.replace(/[.,،]$/, '')) ?? [];
  const english = textsOf('en-US');
  for (const lang of ['zgh-Tfng', 'zgh-Latn', 'zgh-Arab'])
    for (const [key, text] of textsOf(lang))
      if (key.startsWith('learn.'))
        assert.deepEqual(
          formulas(text.replace(/[\u2066\u2069]/g, '')).sort(),
          formulas(english.get(key)!).sort(),
          `${key} in ${lang}`,
        );
});

test('the texts in a second spelling are those of the first', () => {
  for (const lang of Object.keys(SPELLED))
    for (const [file, texts] of inSpelling(lang))
      assert.deepEqual(readTexts(`${lang}/${file}`), texts, `${lang}/${file}: run client/src/i18n/writeSpellings.ts`);
});

test('both weights of the Samoan font have the glottal stop', () => {
  for (const weight of [400, 700]) {
    const font = readFileSync(new URL(`./samoan/glottal-stop-${weight}.woff2`, import.meta.url));
    assert.deepEqual([...charactersOf(font)], ['ʻ'.codePointAt(0)]);
  }
});
