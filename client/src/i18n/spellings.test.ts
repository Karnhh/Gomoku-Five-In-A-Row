import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withLongS } from './dutch/blackletter.ts';
import { withoutMarks } from './samoan/marks.ts';
import { toArabic, toLatin } from './tamazight/spelling.ts';
import { assertOwnScript, namesOf, textsOf } from './testTexts.ts';
import { readTexts } from './textFiles.ts';
import { toLatin as dhivehiInLatin } from './thaana/spelling.ts';
import { charactersOf } from './woff2.ts';
import { inSpelling, SPELLED } from './writeSpellings.ts';

test('takes the marks off Samoan, and nothing else', () => {
  assert.equal(
    withoutMarks('O le taʻaloga a Sāmoa, ʻĀiga: {n} × 10⁵ “ʻōʻō”'),
    'O le taaloga a Samoa, Aiga: {n} × 10⁵ “oo”',
  );
  assert.equal(withoutMarks('José, naïve'), 'José, naïve');
});

test('puts a long s into Dutch in blackletter, except at the end of a word and in names', () => {
  assert.equal(
    withLongS('Als {seconds} stenen, <b>is</b> dus vast: Eval(s)'),
    'Als {seconds} ſtenen, <b>is</b> dus vaſt: Eval(s)',
  );
  assert.equal(withLongS('{n, plural, one {# steen} other {# stenen}}'), '{n, plural, one {# ſteen} other {# ſtenen}}');
  assert.equal(withLongS('robotics-er-2-preview → 3.5-flash-lite'), 'robotics-er-2-preview → 3.5-flash-lite');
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

test('spells Dhivehi in Latin letters as signs and chats in the Maldives do', () => {
  for (const [thaana, latin] of [
    ['ދިވެހި', 'Dhivehi'],
    ['މާލެ', 'Maale'],
    ['އައްޑޫ', 'Addoo'], // a doubled consonant
    ['ކުޅުދުއްފުށި', 'Kulhudhuffushi'],
    ['ފުވައްމުލައް', 'Fuvahmulah'], // no doubling before m, and h at the end
    ['ރަށް', 'Rah'],
    ['ރަތް', 'Raiy'],
    ['ކިހިނެއް', 'Kihineh'],
    ['އެއީ', 'E-ee'], // vowels that would run together
  ]) {
    assert.equal(dhivehiInLatin(thaana), latin);
  }
  assert.equal(dhivehiInLatin('އާނ، {n} ހިލަ؟ ނޫން ←', 'Yes, {n} stones? No →'), 'Aan, {n} hila? Noon →');
  assert.equal(dhivehiInLatin('\u20663² = 9\u2069 ފަތް', '3² = 9 leaves'), '3² = 9 faiy');
  assert.equal(dhivehiInLatin('ފަސް', 'five'), 'fas');
  assert.equal(dhivehiInLatin('ނިއުރޯ-ސިމްބޮލިކް، މިނިމެކްސް', 'Neuro'), 'Neuro-Symbolic, minimax');
});

for (const [lang, sign] of [
  ['dv', /[\u0780-\u07bf]+/g],
  ['zgh-Tfng', /[\u2d30-\u2d7f]+/g],
  ['zgh-Arab', /[\p{Script=Arabic}\p{M}]+/gu],
] as const) {
  test(`${lang}: no text is left in Latin letters, except the names and formulas Persian keeps too`, () => {
    assertOwnScript(textsOf(lang), sign, 'AI', 's', 'ms', 'Eval');
    for (const [code, name] of namesOf(lang)) assert.match(name.replace(sign, ''), /^[ (),،]*$/, code);
  });
}

test('the formulas of the texts in more than one spelling are those of the English ones', () => {
  const formulas = (text: string) =>
    text.match(/O\([^\p{Script=Arabic}\s]*\)|\S+\(.\)|\S+[ᵐₙ]/gu)?.map((formula) => formula.replace(/[.,،]$/, '')) ??
    [];
  const english = textsOf('en-US');
  for (const lang of ['dv', 'dv-Latn', 'zgh-Tfng', 'zgh-Latn', 'zgh-Arab']) {
    for (const [key, text] of textsOf(lang)) {
      if (key.startsWith('learn.')) {
        assert.deepEqual(
          formulas(text.replace(/[\u2066\u2069]/g, '')).sort(),
          formulas(english.get(key)!).sort(),
          `${key} in ${lang}`,
        );
      }
    }
  }
});

test('the texts in a second spelling are those of the first', () => {
  for (const lang of Object.keys(SPELLED)) {
    for (const [file, texts] of inSpelling(lang)) {
      assert.deepEqual(readTexts(`${lang}/${file}`), texts, `${lang}/${file}: run client/src/i18n/writeSpellings.ts`);
    }
  }
});

test('both weights of the Samoan font have the glottal stop', () => {
  for (const weight of [400, 700]) {
    const font = readFileSync(new URL(`./samoan/glottal-stop-${weight}.woff2`, import.meta.url));
    assert.deepEqual([...charactersOf(font)], ['ʻ'.codePointAt(0)]);
  }
});
