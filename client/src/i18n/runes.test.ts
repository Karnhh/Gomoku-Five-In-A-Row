import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { format, writeNumber } from './format.ts';
import { allLanguages, languageName } from './languages.ts';
import { runicNumber } from './runes/numbers.ts';
import { runesOf, spell, toRunes, type Row } from './runes/spelling.ts';
import { inRunes, namesModule, WRITTEN } from './runes/write.ts';
import { assertOwnScript, textsOf } from './testTexts.ts';
import { charactersOf } from './woff2.ts';

const RUNE = /[\u16a0-\u16f8]|\u0308|\u030a/;
const FONTS: Record<string, string> = {
  'non-Runr-x-stavelos': 'runes-staveless',
  'sv-Runr-x-dalrunor': 'runes-dalarna',
};

test('writes numbers in tens with the signs of the rune calendars', () => {
  assert.equal(runicNumber(0), '０');
  assert.equal(runicNumber(15), '１５');
  assert.equal(runicNumber(1_500), '１５００');
  assert.equal(runicNumber(549_946), '５４９\u00a0９４６');
  assert.equal(runicNumber(0.45), '０.４５');
  assert.equal(runicNumber(2.04, 1), '２.０');
  assert.equal(runicNumber(-59), '−５９');
  const value = (signs: string) => Number(signs.replace('\u00a0', '').normalize('NFKC'));
  for (const n of [...Array(12_000).keys(), 1e6, 1.6e9])
    assert.equal(Number(value(runicNumber(n).replace(/\u00a0/g, ''))), n);
  assert.equal(format('{n}', { n: 21 }, 'got-Runr'), '２１');
  assert.equal(writeNumber(1.5, 'non-Runr-x-long', 1), '１.５');
});

test('Dalarna, which wrote its years as we do, keeps our digits and the Swedish comma', () => {
  assert.equal(format('{n}', { n: 21 }, 'sv-Runr-x-dalrunor'), '21');
  assert.equal(writeNumber(0.5, 'sv-Runr-x-dalrunor', 1), '0,5');
  assert.equal(toRunes('15 × 15, 0,45', 'dalarna', new Set()), '15 × 15᛫ 0,45');
});

test('spells as the carvers did', () => {
  const words: [Row, string, string][] = [
    ['long', 'konungr', 'ᚴᚢᚾᚢᚾᚴᛦ'], // a k for every g, and an r of its own at the end
    ['long', 'steinn', 'ᛌᛏᛅᛁᚾ'], // a doubled letter once
    ['long', 'Haraldr', 'ᚼᛅᚱᛅᛚᛏᚱ'], // behind a t the two r were one early on; so on the great stone of Jelling
    ['long', 'faðir', 'ᚠᛅᚦᛁᛦ'],
    ['long', 'eptir', 'ᛁᛒᛏᛁᚱ'], // but not where it had always been an r
    ['long', 'ok', 'ᛅᚢᚴ'],
    ['long', 'land', 'ᛚᚬᚾᛏ'], // the a before an n was heard through the nose
    ['short', 'steinn', 'ᛌᛐᛆᛁᚿ'],
    ['medieval', 'gefa', 'ᚵᛂᚠᛆ'],
    ['medieval', 'dœmi', 'ᛑᚯᛘᛁ'],
    ['english', 'cyning', 'ᚳᚣᚾᛁᛝ'],
    ['english', 'heall', 'ᚻᛠᛚ'],
    ['elder', 'gutani', 'ᚷᚢᛏᚨᚾᛁ'], // the ring of Pietroassa
    ['elder', 'gaggiþ', 'ᚷᚨᛜᛁᚦ'], // Wulfila's gg is ng
    ['elder', 'qiþan', 'ᚲᚹᛁᚦᚨᚾ'],
    ['dalarna', 'Åsen', 'ᛆ\u030aᛌᛂᚿ'],
    ['dalarna', 'växla', 'ᚢᛆ\u0308ᚴᛌᛚᛆ'],
  ];
  for (const [row, word, runes] of words) assert.equal(spell(word, row), runes, word);
});

test('puts dots between the parts of a sentence, and leaves names, values and formulas alone', () => {
  assert.equal(toRunes('Hér, {n} steinar.', 'long', new Set()), 'ᚼᛁᚱ᛫ {n} ᛌᛏᛅᛁᚾᛅᛦ᛬');
  assert.equal(
    toRunes('{n, plural, one {# leikr} other {# leikar}}', 'long', new Set()),
    '{n, plural, one {# ᛚᛅᛁᚴᛦ} other {# ᛚᛅᛁᚴᛅᛦ}}',
  );
  assert.equal(toRunes('1, 2, 3, … 10,000.', 'long', new Set()), '１᛫ ２᛫ ３᛫ … １０\u00a0０００᛬');
  assert.equal(toRunes('0, O, 1 I: ⌘⇧4', 'long', new Set(['O', 'I'])), '0, O, 1 I᛬ ⌘⇧4'); // characters to type
  assert.equal(toRunes('JSON (O(bᵐ)).', 'long', new Set(['JSON'])), 'JSON (O(bᵐ))᛬');
});

test('the texts in runes and the names are those of the texts in letters', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  for (const lang of Object.keys(WRITTEN))
    for (const [file, texts] of inRunes(lang))
      assert.deepEqual(
        JSON.parse(read(`../locales/${lang}/${file}`)),
        texts,
        `${lang}/${file}: run client/src/i18n/runes/write.ts`,
      );
  assert.equal(read('./runes/names.ts'), namesModule(), 'run client/src/i18n/runes/write.ts');
});

test('every language in runes has a name for every other one', () => {
  for (const lang of Object.keys(WRITTEN))
    for (const { code } of allLanguages) assert.match(languageName(code, lang) ?? '', RUNE, `${code} in ${lang}`);
});

for (const [lang, [, row]] of Object.entries(WRITTEN)) {
  const shown = [
    ...textsOf(lang),
    ...allLanguages.map((l) => [`name of ${l.code}`, languageName(l.code, lang)!] as const),
  ];

  test(`${lang}: no text is left in letters, except the names and formulas Persian keeps too`, () => {
    assertOwnScript(
      textsOf(lang),
      (text) =>
        text
          .replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}]/g, ' ')
          .match(/(?:(?![\u16a0-\u16f8])\p{L})+/gu) ?? [],
    );
  });

  test(`${lang}: has only the runes of its row, and both weights of its font have them`, () => {
    const known = new Set([...runesOf(row).join(''), '᛫', '᛬']);
    for (const [key, text] of shown)
      for (const rune of text) if (RUNE.test(rune)) assert.ok(known.has(rune), `${key}: ${rune}`);
    const digits = row === 'dalarna' ? '' : '０１２３４５６７８９';
    for (const weight of [400, 700]) {
      const file = new URL(`./runes/${FONTS[lang] ?? 'runes'}-${weight}.woff2`, import.meta.url);
      const font = charactersOf(readFileSync(file));
      const missing = [...known, ...digits, ' ', '\u00a0'].filter((c) => !font.has(c.codePointAt(0)!));
      assert.deepEqual(missing, []);
    }
  });

  // Taken over as badges in the 1930s: the angular s, single or double, and a single o, t or s by itself.
  // Germany and Austria ban them; as letters of words in another shape they are only writing.
  test(`${lang}: has no rune where it could be taken for a badge`, () => {
    for (const [key, text] of shown) {
      assert.doesNotMatch(text, /ᛋ|[ᛊᛌ]{2}/, key);
      assert.doesNotMatch(text, /(?<![\u16a0-\u16ea]|\p{M})[ᛊᛌᛏᛟᛉ](?![\u16a0-\u16ea]|\p{M})/u, key);
    }
  });
}
