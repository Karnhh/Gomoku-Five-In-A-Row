// Writes locales/yua-Maya/ from the texts of locales/yua/: the same sentences in glyphs. Run it after
// changing one of them: node --experimental-strip-types client/src/i18n/maya/write.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { toGlyphs } from './spelling.ts';

/** What is left of a text without its values, its choices and its markup, as words in letters. */
const wordsOf = (text: string): string[] =>
  text.replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}]/g, ' ').match(/\p{L}+/gu) ?? [];

type Texts = Record<string, string>;

/** One file in glyphs. The words that Persian leaves in letters stay so here. */
export function fileInGlyphs(maya: Texts, persian: Texts): Texts {
  return Object.fromEntries(
    Object.entries(maya).map(([key, text]) => [key, toGlyphs(text, new Set(wordsOf(persian[key])))]),
  );
}

if (process.argv[1]?.endsWith('write.ts')) {
  const locales = new URL('../../locales/', import.meta.url);
  const read = (path: string): Texts => JSON.parse(readFileSync(new URL(path, locales), 'utf8'));
  mkdirSync(new URL('yua-Maya/', locales), { recursive: true });
  for (const file of readdirSync(new URL('yua/', locales))) {
    const texts = fileInGlyphs(read(`yua/${file}`), read(`fa/${file}`));
    writeFileSync(new URL(`yua-Maya/${file}`, locales), JSON.stringify(texts, null, 2) + '\n');
  }
}
