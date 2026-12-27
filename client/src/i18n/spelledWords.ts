// For the scripts that spell the Latin words of a text and leave its marks, formulas, names and abbreviations.
import { FORMULAS, MARKS } from './markup.ts';
import { ABBREVIATIONS, NAMES } from './properNames.ts';

/** Units, keys, and single letters for a place or a number. */
const SIGNS = 'min|ms|px|s|[A-Zbkm]|Enter|Space|Control';

/**
 * Spells every match of `words`, a pattern for a word or for several of them, and leaves what is not a word. `more`
 * names what else stays in this language: "AI", or a letter that is a unit.
 */
export function spelledWords(words: string, spell: (match: string) => string, more = 'AI'): (text: string) => string {
  const named = `(?<![\\p{L}\\d])(?:${NAMES}|${ABBREVIATIONS}|${SIGNS}|${more})(?![\\p{L}’])`;
  const kept = `${MARKS.source}|${FORMULAS.source}|${named}`;
  const tokens = new RegExp(`(${kept})|${words.replaceAll('\\w', `(?!${kept})\\p{Script=Latin}`)}`, 'gu');
  return (text) => text.replace(tokens, (match, name?: string) => name ?? spell(match));
}
