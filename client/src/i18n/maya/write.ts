// Writes locales/yua-Maya/ from the texts of locales/yua/: the same sentences in glyphs. Run it after
// changing one of them: node --experimental-strip-types client/src/i18n/maya/write.ts
import { wordsOf } from '../markup.ts';
import { NAMES_FILE, readTexts, textFiles, writeLanguage, type Texts } from '../textFiles.ts';
import { toGlyphs } from './spelling.ts';

/** One file in glyphs, without the words that Persian leaves in letters. */
function fileInGlyphs(maya: Texts, persian: Texts = {}): Texts {
  return Object.fromEntries(
    Object.entries(maya).map(([key, text]) => [key, toGlyphs(text, new Set(wordsOf(persian[key] ?? '')))]),
  );
}

/** All files in glyphs. */
export function inGlyphs(): Map<string, Texts> {
  const written = new Map(
    textFiles('yua/').map((file) => [file, fileInGlyphs(readTexts(`yua/${file}`), readTexts(`fa/${file}`))]),
  );
  // The glyphs have their own name in catalog.ts.
  const { 'yua-Maya': _, ...names } = readTexts(`yua/${NAMES_FILE}`);
  return written.set(NAMES_FILE, fileInGlyphs(names));
}

if (process.argv[1]?.endsWith('write.ts')) writeLanguage('yua-Maya', inGlyphs());
