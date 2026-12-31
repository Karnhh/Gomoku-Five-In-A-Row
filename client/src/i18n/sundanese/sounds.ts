// The sounds of Sundanese words, for the scripts that write them syllable by syllable.
import { applied, type Rules } from '../rules.ts';

/** One letter for each sound: ŋ for "ng", ñ for "ny", ö for "eu". */
const SOUNDS: Rules = [
  [/[áâ]/g, 'a'],
  [/ê/g, 'é'],
  [/eu/g, 'ö'],
  [/ng/g, 'ŋ'],
  [/ny/g, 'ñ'],
];

/** The sounds of a word. */
export const soundsOf = (word: string): string => applied(SOUNDS, word.toLowerCase());

const VOWELS = 'aiuéoeö';
/** A consonant, a y, r or l behind it, and its vowel; or a vowel that begins a syllable. */
const SYLLABLE = new RegExp(`([^${VOWELS}])([yrl](?=[${VOWELS}]))?([${VOWELS}])?|[${VOWELS}]`, 'gu');

/** A syllable, or a consonant without a vowel. */
interface Syllable {
  /** a vowel by itself; then there is nothing else */
  alone?: string;
  consonant: string;
  /** a y, r or l behind the consonant */
  behind: string;
  vowel: string;
  /** a consonant that ends the syllable of the vowel before it */
  isClosing: boolean;
}

/** The syllables that these sounds make up. */
export const syllablesOf = (sounds: string): Syllable[] =>
  [...sounds.matchAll(SYLLABLE)].map(({ 0: whole, 1: consonant = '', 2: behind = '', 3: vowel = '', index }) => ({
    alone: consonant ? undefined : whole,
    consonant,
    behind,
    vowel,
    isClosing: consonant !== '' && !behind && !vowel && index > 0 && VOWELS.includes(sounds[index - 1]),
  }));

/** "Ka-2", the second: the name of a model looks like it. */
export const ORDINAL = /\bka(?=-\d)/g;
