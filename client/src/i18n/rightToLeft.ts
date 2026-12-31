// What a text needs besides other letters when it is spelled in a script that runs from right to left.
import { MARKS } from './markup.ts';

/** A value, a number, a name or a formula such as O(b^(m/2)), without the full stop behind it. */
const LETTERS = '[\\w\\p{Script=Greek}⁰¹²³⁴-⁹₀-₉ᵐₙ]+';
const BRACKETS = '\\((?:[^()]|\\([^()]*\\))*\\)';
const TERM = `(?:\\{\\w+\\}|…|${LETTERS}(?:[.,\u00a0](?=\\d)${LETTERS})*(?:${BRACKETS})?)`;
/** Terms with signs between them, which would turn around among words that run from right to left. */
const CALCULATION = new RegExp(`${TERM}(?: [=×≤+] ${TERM})+|O${BRACKETS}`, 'gu');
/** The marks that point the other way in such a script. */
const POINTED: Record<string, string> = { ',': '،', ';': '؛', '?': '؟', '→': '←', '←': '→' };
/** A comma of a sentence, not of a message's mark or of a number. */
const PUNCTUATION = new RegExp(`(${MARKS.source}|\\[y, x\\]|0, O, 1)|,(?=\\s|$)|[;?→←]`, 'gu');

/** Keeps calculations in their order and turns the marks that point somewhere. */
export const turned = (text: string): string =>
  text.replace(CALCULATION, '\u2066$&\u2069').replace(PUNCTUATION, (sign, kept?: string) => kept ?? POINTED[sign]);
