// Greek in Latin letters. People type it in many ways; this is the one of road signs and passports (ELOT 743), without
// accents.
import { unmarked } from '@gomoku/shared/text';
import { capitalized } from '../capitals.ts';
import { inRows } from '../letterTable.ts';
import { applied, type Rules } from '../rules.ts';
import { spelledGreek } from './words.ts';

const LETTERS = inRows(
  'α β γ δ ε ζ η θ ι κ λ μ ν ξ ο π ρ σ ς τ υ φ χ ψ ω',
  'a v g d e z i th i k l m n x o p r s s t y f ch ps o',
);
/** Before these letters, and at the end of a word, the pairs lose their voice. */
const VOICELESS = '(?=[θκξπσςτφχψ]|(?!\\p{L}))';
/** Pairs of letters, before the accents go: "άυ" is two sounds. */
const PAIRS: Rules = [
  [/ο[υύ]/g, 'ou'],
  [new RegExp(`([αεη])[υύ]${VOICELESS}`, 'gu'), '$1f'],
  [/([αεη])[υύ]/g, '$1v'],
  [/γ(?=[γξχ])/g, 'n'],
  [/(?<!\p{L})μπ/gu, 'b'],
];
const isCapital = (letter: string): boolean => letter !== letter.toLowerCase();

/** One word, with its capitals. */
function inLetters(word: string): string {
  const plain = unmarked(applied(PAIRS, word.toLowerCase()));
  const latin = [...plain].map((letter) => LETTERS.get(letter) ?? letter).join('');
  if (word.length > 1 && word === word.toUpperCase()) return latin.toUpperCase();
  return isCapital(word[0]) ? capitalized(latin) : latin;
}

/** A Greek text in Latin letters. */
export const inLatin = (text: string): string => spelledGreek(text, inLetters);
