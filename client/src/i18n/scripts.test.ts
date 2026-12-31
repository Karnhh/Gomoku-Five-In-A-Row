// Languages that this site writes in several scripts: their texts are whole, and their fonts have every sign.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { allLanguages, folderOf, type Language } from './catalog.ts';
import { ENGLISH } from './inuktitut/syllabics.ts';
import { direction, numberLocales } from './languages.ts';
import { ABBREVIATIONS, NAMES } from './properNames.ts';
import { fontNamed } from './scriptFonts.ts';
import { assertOwnScript, textsOf } from './testTexts.ts';
import { withoutMarkup } from './markup.ts';
import { charactersOf } from './woff2.ts';
import { SPELLED } from './writeSpellings.ts';
import { written, WRITTEN_STYLES } from './writeFontFaces.ts';

/** Terms that stand in brackets behind their translation, and the names of games and models. */
const TERMS =
  'App Enter ply minimax Minimax negamax quiescence search cutoff terminal test utility move ordering paranoid schema signature chess checkers Go ushabti Lai Sue Thai Ram Khamhaeng'.split(
    ' ',
  );

/** Abbreviations, units and variables. */
const KEPT_WORDS = 'AI IA AA s ms min e px Eval k n α β'.split(' ');

/** The signs of each script. Digits and marks are not letters, so they need no place here. */
const SCRIPTS = {
  ar: /[\p{Script=Arabic}\p{M}]+/gu,
  'ar-x-kufic': /[\p{Script=Arabic}\p{M}]+/gu,
  'ar-Hebr': /[\p{Script=Hebrew}\p{M}]+/gu,
  'ar-Syrc': /[\p{Script=Syriac}\p{M}]+/gu,
  'ar-Samr': /[\p{Script=Samaritan}\p{M}]+/gu,
  'ar-Grek': /[\p{Script=Greek}\p{M}]+/gu,
  'ar-Nbat': /\p{Script=Nabataean}+/gu,
  'ar-Narb': /\p{Script=Old_North_Arabian}+/gu,
  'ar-Sarb': /\p{Script=Old_South_Arabian}+/gu,
  'az-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'az-Armn': /[\p{Script=Armenian}\p{M}]+/gu,
  'az-Cyrl': /\p{Script=Cyrillic}+/gu,
  'az-Geor': /\p{Script=Georgian}+/gu,
  bal: /[\p{Script=Arabic}\p{M}]+/gu,
  'ban-Bali': /[\p{Script=Balinese}\p{M}]+/gu,
  be: /\p{Script=Cyrillic}+/gu,
  bho: /[\p{Script=Devanagari}\p{M}]+/gu,
  'bho-Kthi': /[\p{Script=Kaithi}\p{M}]+/gu,
  'bik-Tglg': /[\p{Script=Tagalog}\p{M}]+/gu,
  bn: /[\p{Script=Bengali}\p{M}]+/gu,
  'bm-Nkoo': /[\p{Script=Nko}\p{M}]+/gu,
  bo: /[\p{Script=Tibetan}\p{M}]+/gu,
  'bo-Phag': /\p{Script=Phags_Pa}+/gu,
  'bo-Soyo': /[\p{Script=Soyombo}\p{M}]+/gu,
  'bo-Zanb': /[\p{Script=Zanabazar_Square}\p{M}]+/gu,
  ce: /\p{Script=Cyrillic}+/gu,
  ckb: /[\p{Script=Arabic}\p{M}]+/gu,
  dz: /[\p{Script=Tibetan}\p{M}]+/gu,
  'eo-Shaw': /\p{Script=Shavian}+/gu,
  'eu-x-irulegi': /[\uff21-\uff5a]+/gu,
  'fr-Dupl': /\p{Script=Duployan}+/gu,
  gu: /[\p{Script=Gujarati}\p{M}]+/gu,
  hi: /[\p{Script=Devanagari}\p{M}]+/gu,
  kok: /[\p{Script=Devanagari}\p{M}]+/gu,
  'kok-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'kok-Knda': /[\p{Script=Kannada}\p{M}]+/gu,
  'kok-Mlym': /[\p{Script=Malayalam}\p{M}]+/gu,
  'kok-Modi': /[\p{Script=Modi}\p{M}]+/gu,
  mr: /[\p{Script=Devanagari}\p{M}]+/gu,
  'nus-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  pa: /[\p{Script=Gurmukhi}\p{M}]+/gu,
  'pa-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'pa-Deva': /[\p{Script=Devanagari}\p{M}]+/gu,
  'pa-Mahj': /\p{Script=Mahajani}+/gu,
  ru: /\p{Script=Cyrillic}+/gu,
  sa: /[\p{Script=Devanagari}\p{M}]+/gu,
  sr: /\p{Script=Cyrillic}+/gu,
  'zh-CN': /\p{Script=Han}+/gu,
  'zh-TW': /\p{Script=Han}+/gu,
  'en-Brai': /\p{Script=Braille}+/gu,
  'ha-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'iu-Cans': /\p{Script=Canadian_Aboriginal}+/gu,
  'ka-Geok': /\p{Script=Georgian}+/gu,
  'ky-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'mai-Tirh': /[\p{Script=Tirhuta}\p{M}]+/gu,
  'pam-x-kulitan': /[\p{Script=Tagalog}\p{M}]+/gu,
  'sat-Beng': /[\p{Script=Bengali}\p{M}]+/gu,
  'sat-Deva': /[\p{Script=Devanagari}\p{M}]+/gu,
  'sat-Orya': /[\p{Script=Oriya}\p{M}]+/gu,
  'su-Sund': /[\p{Script=Sundanese}\p{M}]+/gu,
  'tcy-Tutg': /[\u{11380}-\u{113ff}]+/gu,
  'th-Brai': /\p{Script=Braille}+/gu,
  'ur-Deva': /[\p{Script=Devanagari}\p{M}]+/gu,
  'bn-Sylo': /[\p{Script=Syloti_Nagri}\p{M}]+/gu,
  'el-Cprt': /\p{Script=Cypriot}+/gu,
  'en-Dsrt': /\p{Script=Deseret}+/gu,
  'fa-Mani': /\p{Script=Manichaean}+/gu,
  'got-Goth': /[\p{Script=Gothic}\p{M}]+/gu,
  'gu-Khoj': /[\p{Script=Khojki}\p{M}]+/gu,
  'id-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'ky-Orkh': /\p{Script=Old_Turkic}+/gu,
  'mai-Newa': /[\p{Script=Newa}\p{M}]+/gu,
  'mk-Glag': /\p{Script=Glagolitic}+/gu,
  'mr-Modi': /[\p{Script=Modi}\p{M}]+/gu,
  'sa-Brah': /[\p{Script=Brahmi}\p{M}]+/gu,
  'sa-Gran': /[\p{Script=Grantha}\p{M}\u200c]+/gu,
  'sa-Nand': /[\p{Script=Nandinagari}\p{M}]+/gu,
  'sa-Shrd': /[\p{Script=Sharada}\p{M}]+/gu,
  'sa-Sidd': /[\p{Script=Siddham}\p{M}]+/gu,
  'sa-Sinh': /[\p{Script=Sinhala}\p{M}]+/gu,
  'su-Java': /[\p{Script=Javanese}\p{M}]+/gu,
  'sw-Arab': /[\p{Script=Arabic}\p{M}]+/gu,
  'zh-Bopo': /[\p{Script=Bopomofo}\p{Lm}]+/gu,
};
/** Names keep their letters, and in Basque their endings: "Googlek", "B-ren". */
const NAMED = new RegExp(`(?:${NAMES}|AA|${ABBREVIATIONS}|[ABC])-?\\p{Ll}*`, 'gu');
const NAMES_WITH_ENDINGS = [...textsOf('eu').values()]
  .flatMap((text) => text.match(NAMED) ?? [])
  .flatMap((name) => name.split(/[^\p{L}]+/u));

/** What the text a language is spelled from has in Latin letters, if those are not its own. */
function latinIn(lang: string): string[] {
  const texts = [...textsOf(SPELLED[lang]?.[0] ?? lang).values()].map(withoutMarkup).join(' ');
  const words = texts.match(/\p{Script=Latin}+/gu) ?? [];
  const isItsOwn = words.join('').length > texts.length / 2;
  return isItsOwn || !(lang in SPELLED) ? [] : words;
}

for (const [lang, sign] of Object.entries(SCRIPTS)) {
  test(`${lang}: no text is left in other letters, except the names and formulas Persian keeps too`, () => {
    const names = { 'eu-x-irulegi': NAMES_WITH_ENDINGS, 'iu-Cans': ENGLISH }[lang] ?? latinIn(lang);
    assertOwnScript(textsOf(lang), sign, ...KEPT_WORDS, ...TERMS, ...names);
  });
}

const byCode = new Map<string, Language>(allLanguages.map((language) => [language.code, language]));

/** A file of a font: one of this folder, or of a package. */
const contentOf = (file: string): Buffer =>
  readFileSync(new URL(file.startsWith('@') ? `../../../node_modules/${file}` : `./${file}`, import.meta.url));

test('a font of this site has every sign its language shows', () => {
  let checked = 0;
  for (const language of byCode.values()) {
    const { files, isFor } = fontNamed(language.font?.family ?? '');
    const script = SCRIPTS[folderOf(language) as keyof typeof SCRIPTS];
    if (!files.length || !script) continue;
    const texts = textsOf(language.code);
    texts.delete('photo.cameraSideWords'); // from the names a device gives its cameras
    const signs = [...new Set([...texts.values()].flatMap((text) => text.match(script) ?? []).join(''))];
    assert.deepEqual(
      signs.filter((sign) => !isFor(sign)),
      [],
      `${language.code}: letters in scriptFonts.ts`,
    );
    for (const file of files) {
      const has = charactersOf(contentOf(file));
      const lacks = signs.filter((sign) => !has.has(sign.codePointAt(0)!));
      assert.deepEqual(lacks, [], `${language.code}: ${file}`);
      checked++;
    }
  }
  assert.ok(checked >= 40, `only ${checked} fonts`);
});

test('the script decides which way a page of Arabic reads and which digits a page of Dzongkha has', () => {
  for (const { code } of allLanguages.filter((language) => language.code.split('-')[0] === 'ar')) {
    assert.equal(direction(code), /-(?:Latn|Grek)$/.test(code) ? 'ltr' : 'rtl', code);
  }
  const digits = (lang: string) => new Intl.NumberFormat(numberLocales(lang)).format(123456);
  assert.equal(digits('dz'), '༡,༢༣,༤༥༦');
  assert.equal(digits('dz-x-joyig'), '༡,༢༣,༤༥༦');
  assert.equal(digits('dz-Latn'), '1,23,456');
  assert.equal(digits('ar-Samr'), '123,456');
  assert.equal(digits('ckb'), '١٢٣٬٤٥٦');
  for (const lang of ['fa-Latn', 'bal-Latn', 'mai-Tirh', 'sat-Deva', 'ur-Deva']) {
    assert.match(digits(lang), /^[\d,]+$/, lang);
  }
  assert.equal(digits('bm-Nkoo'), '߁߂߃,߄߅߆');
});

test('the stylesheets made from a table have its rules (if not: writeFontFaces.ts)', async () => {
  for (const styles of WRITTEN_STYLES) assert.equal(readFileSync(styles.file, 'utf8'), await written(styles));
});

test('a script that runs from right to left keeps its own font', () => {
  const order = [...readFileSync(new URL('./scripts.css', import.meta.url), 'utf8').matchAll(/@import '\.\/(.+)'/g)];
  const place = (file: string) => order.findIndex(([, name]) => name === file);
  // both name the fonts of the page, and the later one wins
  assert.ok(place('rtl.css') >= 0 && place('rtl.css') < place('scriptStyles.css'), 'rtl.css comes first');
});
