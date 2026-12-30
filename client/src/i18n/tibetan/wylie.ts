// Tibetan in Latin letters after Turrell Wylie (1959): letter for letter, as scholars and catalogs write it.
import { eachSyllable, type Syllable } from './syllables.ts';

/** One syllable. */
function wylieOf({ before, stack, vowel, after }: Syllable): string {
  const letters = stack.join('');
  // "g.yag" has a g in front of the y, "gyag" one above it
  const point = before === 'g' && stack[0] === 'y' ? '.' : '';
  return `${before}${point}${letters === 'a' ? '' : letters}${vowel}${after.join('')}`;
}

/** A Tibetan text in Latin letters. The letter འ is an apostrophe, a round one as everywhere on this site. */
export const inWylie = (text: string): string =>
  eachSyllable(text, (syllable) => wylieOf(syllable).replaceAll("'", '’'), { between: ' ', last: '', stop: '/' });
