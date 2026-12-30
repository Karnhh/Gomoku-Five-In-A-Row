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

export const soundsOf = (word: string): string => applied(SOUNDS, word.toLowerCase());

/** A consonant, a y, r or l behind it, and its vowel; or a vowel that begins a syllable. */
export const SYLLABLE = /([^aiuéoeö])([yrl](?=[aiuéoeö]))?([aiuéoeö])?|[aiuéoeö]/gu;
