// The texts of the languages, for the tests.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

/** All texts of a language as "file.key" → text. */
export function textsOf(lang: string): Map<string, string> {
  const folder = new URL(`../locales/${lang}/`, import.meta.url);
  const out = new Map<string, string>();
  for (const file of readdirSync(folder)) {
    const json: Record<string, string> = JSON.parse(readFileSync(new URL(file, folder), 'utf8'));
    for (const [key, text] of Object.entries(json)) out.set(`${file.replace('.json', '')}.${key}`, text);
  }
  return out;
}

/**
 * For a language in a script of its own: fails at a word left in letters, unless Persian keeps it too.
 * Those are names, code and formulas.
 */
export function assertOwnScript(
  texts: ReadonlyMap<string, string>,
  lettersOf: (text: string) => readonly string[],
): void {
  const persian = textsOf('fa');
  for (const [key, text] of texts) {
    const kept = new Set(['Gomoku', ...lettersOf(persian.get(key)!)]);
    for (const word of lettersOf(text)) assert.ok(kept.has(word), `${key}: ${word}`);
  }
}
