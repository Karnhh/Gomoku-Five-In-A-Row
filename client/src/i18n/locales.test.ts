// Keeps every language folder in step with the English one and with the code. A failure names the
// language, the file and the key.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { OWN_NUMBERS } from './format.ts';
import { parse, valueNames, type Part } from './messageParser.ts';
import { folderOf } from './catalog.ts';
import { allLanguages, numberLocales, pluralLocales, type Language } from './languages.ts';
import { textsOf } from './testTexts.ts';

const src = new URL('../', import.meta.url);
const folders = readdirSync(new URL('locales/', src), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const english = textsOf('en-US');
const englishValues = new Map([...english].map(([key, text]) => [key, valueNames(text)]));

/** The plural arguments of a message, each with its options. */
function plurals(message: string): string[][] {
  const found: string[][] = [];
  const visit = (part: Part): void => {
    if (typeof part === 'string' || part.kind === 'value') return;
    if (part.kind === 'bold') {
      part.parts.forEach(visit);
    } else {
      if (part.kind === 'plural') found.push([...part.options.keys()]);
      for (const parts of part.options.values()) parts.forEach(visit);
    }
  };
  parse(message).forEach(visit);
  return found;
}

/** Not for a choice such as "=2 or not". */
function needsGrammar(options: readonly string[]): boolean {
  const exact = options.filter((option) => option.startsWith('='));
  return !exact.length || options.length > exact.length + 1;
}

/** A text as it looks on a button: no marks for bold words or line breaks, no arrows or spaces around it. */
const label = (text: string) => text.replace(/<[^>]+>|[\u00ad\u200b]/g, '').replace(/^[\s←→×☰…]+|[\s←→×☰…]+$/g, '');

/** The mark “ in braille stands in front of a word. The one for ” is a letter in Thai, so the rest of the text follows. */
const IN_BRAILLE = /(?<![\u2800-\u28ff])\u2826(?=(.+))/gsu;

/** What a text has between quotation marks, whichever a language uses. Swedish has the same ones on both sides, Slovenian »these«. */
const quoted = (text: string) =>
  [...text.matchAll(IN_BRAILLE), ...text.matchAll(/[“”„«»「]([^“”„«»「」]+)[“”«»」]/g)].map(([, inside]) =>
    label(inside).replace(/[.,]$/, ''),
  );

const labelKeys = new Map<string, string[]>();
for (const [key, text] of english) {
  const name = label(text).toLowerCase();
  const keys = labelKeys.get(name) ?? [];
  keys.push(key);
  labelKeys.set(name, keys);
}

/** The buttons, tabs and headings an English text names: for each, the keys of the texts it may be. */
const named = new Map(
  [...english].map(([key, text]) => [
    key,
    quoted(text)
      .map((name) => labelKeys.get(name.toLowerCase()) ?? [])
      .filter((keys) => keys.length > 0),
  ]),
);

/** The last letter of a label may change: Georgian declines the name. */
const namesOneOf = (labels: readonly string[], text: string): boolean =>
  labels
    .map((name) => (name.length > 3 ? name.slice(0, -1) : name))
    .some((start) => quoted(text).some((name) => name.startsWith(start)));

test('every folder is a listed language and the other way round', () => {
  assert.deepEqual(folders.sort(), [...new Set(allLanguages.map(folderOf))].sort());
});

for (const language of allLanguages) {
  const { code: lang, draft }: Language = language;
  const own = textsOf(lang);

  test(`${lang}: every letter with a mark is one character where Unicode has it`, () => {
    for (const [key, text] of own) assert.equal(text, text.normalize('NFC'), `${lang} ${key}`);
  });

  test(`${lang}: no sign stands behind a zero-width non-joiner, where Safari draws a dotted circle`, () => {
    for (const [key, text] of own) assert.doesNotMatch(text, /\u200c\p{M}/u, `${lang} ${key}`);
  });

  test(`${lang}: has only known texts, with the same values as English`, () => {
    for (const [key, text] of own) {
      const source = english.get(key);
      assert.ok(source !== undefined, `${lang} ${key} is not in English`);
      // only punctuation, such as the comma in a list, may have no counterpart
      assert.ok(text.trim() || !/\p{L}/u.test(source), `${lang} ${key} is empty`);
      // a language may leave a value out ("a friend" for 1), but can't use one the code doesn't pass
      const passed = englishValues.get(key)!;
      for (const name of valueNames(text)) assert.ok(passed.includes(name), `${lang} ${key} uses unknown {${name}}`);
      assert.equal(text.includes('<b>'), source.includes('<b>'), `${lang} ${key}: bold in one language only`);
    }
  });

  test(`${lang}: a text that another one follows ends in a space`, () => {
    if (['ja', 'zh-CN', 'zh-TW'].includes(lang)) return; // no spaces between words
    for (const [key, text] of own) {
      assert.ok(!english.get(key)?.endsWith(' ') || text.endsWith(' '), `${lang} ${key} needs a space at its end`);
    }
  });

  test(`${lang}: no ending stands behind a player whose color follows in brackets`, () => {
    // "1. jokalaria (Beltza)ren zain" is wrong in Latin letters; Japanese and Nepali do write it so
    for (const key of ['toMove', 'waitingFor', 'winnerAndReason']) {
      assert.doesNotMatch(own.get(`multiplayer.${key}`)?.normalize('NFKC') ?? '', /\{player\}\p{Script=Latin}/u, key);
    }
  });

  test(`${lang}: the manual calls the player-number option what the game calls it`, () => {
    const option = own.get('multiplayer.playerNumbersOnStones');
    const description = own.get('manual.showsEachStonesPlayerNumber');
    if (draft && (!option || !description)) return;
    assert.ok(option && description?.startsWith(`<b>${option}</b>`));
  });

  test(`${lang}: a text that is given the name of a setting uses it, and does not write out another one`, () => {
    for (const [key, text] of own) {
      if (englishValues.get(key)!.includes('label')) assert.ok(valueNames(text).includes('label'), `${lang} ${key}`);
    }
  });

  test(`${lang}: a text that names a button in quotation marks uses its label`, () => {
    for (const [key, text] of own) {
      assert.doesNotMatch(text.replace(/'[{}]'/g, ''), /["']/, `${lang} ${key}: straight quotation marks`);
      const buttons = (named.get(key) ?? []).map((keys) => keys.flatMap((k) => own.get(k) ?? []).map(label));
      for (const labels of buttons) {
        if (draft && !labels.length) continue;
        assert.ok(namesOneOf(labels, text), `${lang} ${key} does not name “${labels[0]}”`);
      }
    }
  });

  test(`${lang}: camera names use a pipe between words for lens detection`, () => {
    const sides = own.get('photo.cameraSideWords');
    if (draft && !sides) return;
    const words = sides?.split('|') ?? [];
    const validWord = (word: string) => /\p{L}/u.test(word) && /^[\p{L}\p{M}\p{N}\p{Cf} ’'-]+$/u.test(word);
    assert.ok(words.length >= 2 && words.every(validWord), `${lang} photo.cameraSideWords needs | between words`);
  });

  test(`${lang}: has rules for numbers and plurals, its own or borrowed ones`, () => {
    if (lang in OWN_NUMBERS) return;
    const known = (kind: { supportedLocalesOf(tags: string[]): string[] }, tags: string[]) =>
      kind.supportedLocalesOf(tags.filter((tag) => tag !== 'en' || lang.startsWith('en'))).length > 0;
    assert.ok(known(Intl.NumberFormat, numberLocales(lang)), `${lang} needs numbersLike in catalog.ts`);
    assert.ok(known(Intl.PluralRules, pluralLocales(lang)), `${lang} needs pluralsLike in catalog.ts`);
  });

  test(`${lang}: names its own digits in catalog.ts, which Safari would not choose by itself`, () => {
    const [digit] = own.get('play.player1')?.match(/(?![0-9])\p{Nd}/u) ?? [];
    if (lang in OWN_NUMBERS || !digit) return;
    assert.match(numberLocales(lang)[0], /-u-nu-/, `${lang} needs numbersLike in catalog.ts`);
    assert.equal(new Intl.NumberFormat(numberLocales(lang)).format(1), digit);
  });

  test(`${lang}: gives every plural the forms the language needs`, () => {
    const needed = new Intl.PluralRules(pluralLocales(lang)).resolvedOptions().pluralCategories;
    for (const [key, text] of own) {
      for (const options of plurals(text).filter(needsGrammar)) {
        assert.deepEqual(
          needed.filter((form) => !options.includes(form)),
          [],
          `${lang} ${key} lacks forms`,
        );
      }
    }
  });

  test(`${lang}: is complete, or marked as a draft`, (t) => {
    const missing = [...english.keys()].filter((key) => !own.has(key));
    if (draft) t.diagnostic(`${lang}: ${own.size} of ${english.size} texts translated`);
    else assert.deepEqual(missing, [], `${lang} misses ${missing.length} texts`);
  });
}

test('American and British English say the same', () => {
  const american: Record<string, string> = {
    colour: 'color',
    analys: 'analyz', // analyse, analysing; not analysis
    centre: 'center',
    licence: 'license',
    specialised: 'specialized',
    draughts: 'checkers',
    autumn: 'fall',
    'noughts and crosses on 3×3': 'tic-tac-toe on 3×3',
    'noughts and crosses': 'tic-tac-toe',
    'game tree of tic-tac-toe': 'tic-tac-toe game tree',
  };
  const spelling = (text: string) =>
    Object.entries(american).reduce(
      (words, [gb, us]) => words.replace(new RegExp(`${gb}(?!is)`, 'g'), us),
      text.toLowerCase(),
    );
  for (const [key, text] of textsOf('en-GB')) {
    assert.equal(spelling(text), english.get(key)?.toLowerCase(), key);
    assert.doesNotMatch(text.replace(/\{\w+/g, ''), /\b(color|center|analyz|gray|favor|behavior)/i, `en-GB ${key}`);
  }
});
