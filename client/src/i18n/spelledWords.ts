// For the scripts that spell the Latin words of a text and leave its marks, formulas, names and abbreviations.
import { FORMULAS, MARKS } from './markup.ts';
import { ABBREVIATIONS, NAMES } from './properNames.ts';

/** Keys, and single letters for a place or a number. O is a word in several languages, "or" or "it". */
const SIGNS = '[A-NP-Zbkm]|Enter|Space|Control';
const UNITS = 'min|ms|px|s';

/**
 * Spells every match of `words`, a pattern for a word or for several of them, and leaves what is not a word. `more`
 * names what else stays in this language: "AI", or a letter that is a unit. A unit that is a word there is left out of
 * `units`.
 */
export function spelledWords(
  words: string,
  spell: (match: string) => string,
  more = 'AI',
  units = UNITS,
): (text: string) => string {
  const named = `(?<![\\p{L}\\p{M}\\d])(?:${NAMES}|${ABBREVIATIONS}|${SIGNS}|${units}|${more})(?![\\p{L}\\p{M}’])`;
  const kept = `${MARKS.source}|${FORMULAS.source}|${named}`;
  const tokens = new RegExp(`(${kept})|${words.replaceAll('\\w', `(?!${kept})\\p{Script=Latin}`)}`, 'gu');
  return (text) => text.replace(tokens, (match, name?: string) => name ?? spell(match));
}
