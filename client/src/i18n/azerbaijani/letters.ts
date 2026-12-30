// The Latin letters of Azerbaijani, for the scripts that are spelled from them.
import { capitalized } from '../capitals.ts';
import { spelledWords } from '../spelledWords.ts';

/** A word in small letters. Azerbaijani has two letters i, with a dot and without one, also as capitals. */
export const small = (word: string): string => word.replaceAll('İ', 'i').replaceAll('I', 'ı').toLowerCase();

/** False behind the end of a word too. */
export const isVowel = (letter: string | undefined): boolean => letter !== undefined && 'aeəıioöuü'.includes(letter);

/** Spells the words of a text. A term of the program keeps its letters. */
export const spelledFromLatin = (spell: (word: string) => string): ((text: string) => string) =>
  spelledWords('\\w+', spell, 'schema');

/** Gives a word the capital that its Latin spelling has. */
export const withCapital = (latin: string, spelled: string): string =>
  small(latin[0]) === latin[0] ? spelled : capitalized(spelled);
