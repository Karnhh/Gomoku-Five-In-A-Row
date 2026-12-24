// Writes the languages in runes from texts in Latin letters: Old Norse, Old English and Gothic from texts/,
// Swedish from locales/sv/, and what they call the languages of the menu from texts/names.json. Run it after changing one of them:
// node --experimental-strip-types client/src/i18n/runes/write.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { toRunes, type Row } from './spelling.ts';

/** The languages in runes: where the texts of each come from, and the row it is written in. */
export const WRITTEN: Record<string, readonly [source: string, row: Row]> = {
  'got-Runr': ['runes/texts/got/', 'elder'],
  'ang-Runr': ['runes/texts/ang/', 'english'],
  'non-Runr-x-long': ['runes/texts/non/', 'long'],
  'non-Runr-x-short': ['runes/texts/non/', 'short'],
  'non-Runr-x-stavelos': ['runes/texts/non/', 'short'],
  'non-Runr-x-medieval': ['runes/texts/non/', 'medieval'],
  'sv-Runr-x-dalrunor': ['../locales/sv/', 'dalarna'],
};

/** What is left of a text without its values, choices, markup and names of models, as words in letters. */
const wordsOf = (text: string): string[] =>
  text
    .replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}]|(?:[a-z]+-)+\d[\w.-]*/g, ' ')
    .match(/\p{L}+/gu) ?? [];

type Texts = Record<string, string>;
const i18n = new URL('../', import.meta.url);
const read = (path: string): Texts => JSON.parse(readFileSync(new URL(path, i18n), 'utf8'));

/** The files of a language in runes. The words that Persian leaves in letters stay so here. */
export function inRunes(lang: string): Map<string, Texts> {
  const [source, row] = WRITTEN[lang];
  return new Map(
    readdirSync(new URL(source, i18n)).map((file) => {
      const persian = read(`../locales/fa/${file}`);
      const texts = Object.entries(read(source + file)).map(([key, text]) => [
        key,
        toRunes(text, row, new Set(wordsOf(persian[key]))),
      ]);
      return [file, Object.fromEntries(texts)];
    }),
  );
}

/** The module names.ts: what each of these languages calls all languages. */
export function namesModule(): string {
  const names: Record<string, Texts> = JSON.parse(readFileSync(new URL('runes/texts/names.json', i18n), 'utf8'));
  const languages = Object.entries(WRITTEN).map(([lang, [, row]]) => {
    const own = Object.entries(names[lang.split('-')[0]]).map(
      ([code, name]) => `    ${/-/.test(code) ? `'${code}'` : code}: '${toRunes(name, row, new Set())}',\n`,
    );
    return `  '${lang}': {\n${own.join('')}  },\n`;
  });
  return `// Written by write.ts from texts/names.json.

/** What the languages in runes call the languages of the menu. */
export const NAMES_IN_RUNES: Partial<Record<string, Partial<Record<string, string>>>> = {
${languages.join('')}};
`;
}

if (process.argv[1]?.endsWith('write.ts')) {
  writeFileSync(new URL('runes/names.ts', i18n), namesModule());
  for (const lang of Object.keys(WRITTEN)) {
    const folder = new URL(`../locales/${lang}/`, i18n);
    mkdirSync(folder, { recursive: true });
    for (const [file, texts] of inRunes(lang))
      writeFileSync(new URL(file, folder), JSON.stringify(texts, null, 2) + '\n');
  }
}
