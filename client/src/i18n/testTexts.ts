// The texts of the languages, for the tests.
import assert from 'node:assert/strict';
import { LanguageNames } from './languageNames.ts';
import { suited } from './languages.ts';
import { withoutMarkup } from './markup.ts';
import { NAMES_FILE, readTexts, textFiles } from './textFiles.ts';

/** What a language calls the others, by its names.json; empty for English, whose names are in catalog.ts. */
export function namesOf(lang: string): Map<string, string> {
  try {
    return new Map(Object.entries(readTexts(`${lang}/${NAMES_FILE}`)));
  } catch {
    return new Map(); // no such file
  }
}

/** The names of the languages for a reader, as the page has them once its texts are there. */
export function languageNamesFor(reader: string): LanguageNames {
  const names = [...namesOf(suited(reader) ?? '')].map(([code, name]) => [`names.${code}`, name]);
  return new LanguageNames(reader, Object.fromEntries(names));
}

/** All texts of a language as "file.key" → text, without the names of the languages. */
export function textsOf(lang: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const file of textFiles(`${lang}/`))
    for (const [key, text] of Object.entries(readTexts(`${lang}/${file}`)))
      out.set(`${file.replace('.json', '')}.${key}`, text);
  return out;
}

/**
 * For a language in a script of its own, whose signs `sign` matches: fails at a word left in other letters,
 * unless Persian keeps it too. Those are names, code and formulas. `names` are kept besides.
 */
export function assertOwnScript(texts: ReadonlyMap<string, string>, sign: RegExp, ...names: string[]): void {
  const persian = textsOf('fa');
  const lettersOf = (text: string) =>
    withoutMarkup(text)
      .replace(sign, ' ')
      .match(/\p{L}+/gu) ?? [];
  for (const [key, text] of texts) {
    const kept = new Set(['Gomoku', ...names, ...lettersOf(persian.get(key)!)]);
    for (const word of lettersOf(text)) assert.ok(kept.has(word), `${key}: ${word}`);
  }
}
