// Greek in Latin letters. People type it in many ways; this is the one of road signs and passports (ELOT 743), without
// accents.
import { inRows } from '../letterTable.ts';
import { applied, type Rules } from '../rules.ts';

const LETTERS = inRows(
  'α β γ δ ε ζ η θ ι κ λ μ ν ξ ο π ρ σ ς τ υ φ χ ψ ω',
  'a v g d e z i th i k l m n x o p r s s t y f ch ps o',
);
const VOICELESS = '(?=[θκξπσςτφχψ]|(?!\\p{L}))';
/** Pairs of letters, before the accents go: "άυ" is two sounds. */
const PAIRS: Rules = [
  [/ο[υύ]/g, 'ou'],
  [new RegExp(`([αεη])[υύ]${VOICELESS}`, 'gu'), '$1f'],
  [/([αεη])[υύ]/g, '$1v'],
  [/γ(?=[γξχ])/g, 'n'],
  [/(?<!\p{L})μπ/gu, 'b'],
];
/** A letter alone is a word only if it is one of these; others are names of values, such as α. */
const WORD = /(?<!\p{L})(?:[Ά-ώ]{2,}|[οηήωώΟΗΉΩ])(?!\p{L})/gu;
const isCapital = (letter: string): boolean => letter !== letter.toLowerCase();

function inLetters(word: string): string {
  const plain = applied(PAIRS, word.toLowerCase())
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const latin = [...plain].map((letter) => LETTERS.get(letter) ?? letter).join('');
  if (word.length > 1 && word === word.toUpperCase()) return latin.toUpperCase();
  return isCapital(word[0]) ? latin.replace(/^./u, (first) => first.toUpperCase()) : latin;
}

/** The Greek question mark looks like a semicolon, and the raised dot behind a word is the Greek semicolon. */
export const inLatin = (text: string): string =>
  text
    .normalize('NFC')
    .replace(WORD, inLetters)
    .replaceAll(';', '?')
    .replace(/(?<=\S)·(?=\s)/gu, ';');
