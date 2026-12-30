// Capital letters for texts whose own script has none, when they are spelled in Latin letters.

/**
 * Finds the first letter of the text, of its sentences and of the words in quotation marks, unless the English text
 * begins there with a small letter. `letter` is what matches one letter of the script the text is written in.
 */
export function firstLetters(english: string, letter: string): RegExp {
  const starts = ['(?:[.!?]|(?<!, )…)\\s', ': <b>']; // not in "1, 2, … players"
  if (/^\{\w+, plural, [^{]*\{\p{Lu}/u.test(english)) starts.push('^\\{\\w+, plural, .*(?:=\\d+|other) \\{');
  if (!/^\s*\p{Ll}/u.test(english)) starts.push('^\\s*(?:<b>)?');
  if (!/“\p{Ll}/u.test(english)) starts.push('“');
  if (/<\/b> \p{Lu}/u.test(english)) starts.push('</b> ');
  return new RegExp(`(?<=${starts.join('|')})${letter}`, 'gu');
}

/** The capital of a letter. */
export const upper = (letter: string): string => letter.toUpperCase();

/** A word with a capital at its start. */
export const capitalized = (word: string): string => word.replace(/^./u, upper);

/** The places in a text where Latin letters have a capital, and a function that gives a word the one it has there. */
export function capitalsOf(text: string, english: string, letter: string): (latin: string, at: number) => string {
  const places = new Set([...text.matchAll(firstLetters(english, letter))].map(({ index }) => index));
  return (latin, at) => (places.has(at) ? latin.replace(/^\p{L}/u, upper) : latin);
}
