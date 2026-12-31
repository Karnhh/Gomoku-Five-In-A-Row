// Writes the languages in runes from texts in Latin letters: Old Norse, Old English and Gothic from texts/,
// Swedish from locales/sv/. What they call the languages of the menu is in texts/*/names.json. Run it after changing one of them:
// node --experimental-strip-types client/src/i18n/runes/write.ts
import { wordsOf } from '../markup.ts';
import { mapTexts, NAMES_FILE, readTexts, textFiles, writeLanguage, type Texts } from '../textFiles.ts';
import { toRunes, type Row } from './spelling.ts';

/** The folder of the texts that no page shows in letters. */
const TEXTS = '../i18n/runes/texts/';

/** The languages in runes: where the texts of each come from, and the row it is written in. */
export const WRITTEN: Record<string, readonly [source: string, row: Row]> = {
  'got-Runr': [`${TEXTS}got/`, 'elder'],
  'ang-Runr': [`${TEXTS}ang/`, 'english'],
  'non-Runr-x-long': [`${TEXTS}non/`, 'long'],
  'non-Runr-x-short': [`${TEXTS}non/`, 'short'],
  'non-Runr-x-stavelos': [`${TEXTS}non/`, 'short'],
  'non-Runr-x-medieval': [`${TEXTS}non/`, 'medieval'],
  'sv-Runr-x-dalrunor': ['sv/', 'dalarna'],
};

/** Texts in runes, but for the words that stay in letters. */
const carve = (texts: Texts, row: Row, keptWords: (key: string) => string[]): Texts =>
  mapTexts(texts, (text, key) => toRunes(text, row, new Set(keptWords(key))));

/** The files of a language in runes. The words that Persian leaves in letters stay so here. */
export function inRunes(lang: string): Map<string, Texts> {
  const [source, row] = WRITTEN[lang];
  const written = new Map(
    textFiles(source).map((file) => {
      const persian = readTexts(`fa/${file}`);
      return [file, carve(readTexts(source + file), row, (key) => wordsOf(persian[key]))];
    }),
  );
  // Swedish leaves most names to the browser, which has none in runes, so they have a list of their own.
  const names = readTexts(`${TEXTS}${lang.split('-')[0]}/${NAMES_FILE}`);
  written.set(
    NAMES_FILE,
    carve(names, row, () => []),
  );
  return written;
}

if (process.argv[1]?.endsWith('write.ts')) for (const lang of Object.keys(WRITTEN)) writeLanguage(lang, inRunes(lang));
