// Writes the folders of the languages that are written in a second way: the same sentences, spelled by rules.
// Run it after changing a source: node --experimental-strip-types client/src/i18n/writeSpellings.ts
import { withoutMarks } from './samoan/marks.ts';
import { mapTexts, NAMES_FILE, readTexts, textFiles, writeLanguage, type Texts } from './textFiles.ts';

/** The language that has the texts, and what spells each of them. */
export const SPELLED: Record<string, readonly [source: string, spell: (text: string) => string]> = {
  'sm-x-nomarks': ['sm', withoutMarks],
};

/** The files of a language in its second spelling. Its own name is in catalog.ts, not in its names. */
export function inSpelling(lang: string): Map<string, Texts> {
  const [source, spell] = SPELLED[lang];
  const written = new Map(
    textFiles(`${source}/`).map((file) => [file, mapTexts(readTexts(`${source}/${file}`), spell)]),
  );
  const { [lang]: _, ...names } = readTexts(`${source}/${NAMES_FILE}`);
  return written.set(NAMES_FILE, mapTexts(names, spell));
}

if (process.argv[1]?.endsWith('writeSpellings.ts'))
  for (const lang of Object.keys(SPELLED)) writeLanguage(lang, inSpelling(lang));
