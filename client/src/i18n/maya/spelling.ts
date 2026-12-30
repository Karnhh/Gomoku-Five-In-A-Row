// Writes Yucatec Maya in Maya syllable signs, as scribes spelled words by their sound. A sign is a
// consonant and a vowel. A consonant at the end of a syllable takes the vowel before it, which stays
// silent: tuunich is tu-ni-chi. Long vowels and tones are not written, nor was there a sign for p’, whose
// words use those of p. Letters that Maya lacks take the nearest one: internet is i-ni-te-le-ne-te.
import { FORMULAS, MARKS, replaceTokens, tokens } from '../markup.ts';
import { fullWidth } from '../signs.ts';
import { mayaNumber } from './numbers.ts';

/** The consonants that have signs; the empty one is for a vowel by itself. */
const CONSONANTS = ['', ...'b ch ch’ j k k’ l m n p s t t’ ts ts’ w x y'.split(' ')];
const VOWELS = 'aeiou';
/** For letters without a sign, the one that sounds most like them. */
// prettier-ignore
const NEAREST: Record<string, string> = {
  sh: 'x', d: 't', f: 'p', g: 'k', h: '', r: 'l', v: 'b', z: 's', ñ: 'n', 'p’': 'p',
};

/** What the texts call by a loan or a sign that has a Maya description, and names in their Maya sound. */
const SPOKEN: Record<string, string> = {
  min: 'minuto',
  s: 'segundo',
  ms: 'mejen segundo', // small seconds
  px: 'mejen ch’aaj', // small drops
  k: 'ka', // "we", "our"
  Eval: 'xook', // counting
  schema: 'bixil', // the shape of a thing
  'Tic-Tac-Toe': 'óoxp’éel tu t’o’olil', // three in a row
  Tic: 'óoxp’éel',
  Tac: 'tu',
  Toe: 't’o’olil',
  Lai: 'layi',
  Sue: 'suyu',
  Thai: 'tayi',
  Ram: 'rama',
  Khamhaeng: 'kamjeng',
  silábica: 'silabika',
};

/**
 * The sign of a syllable. Unicode has no Maya syllables yet, so the texts have them in full-width Latin
 * letters, which the site's font draws as signs. Where that font is missing (the title of a browser tab, a
 * screen reader, an editor) they can still be read: ｔｕｎｉｃｈｉ.
 */
export const signOf = (consonant: string, vowel: string): string => fullWidth(consonant + vowel).replaceAll('’', 'ʼ');

/** All syllables. */
export const syllables = CONSONANTS.flatMap((consonant) => [...VOWELS].map((vowel) => [consonant, vowel] as const));

/** A word without its tones: "báaxal" → "baaxal". */
const flat = (word: string): string =>
  word
    .toLowerCase()
    .normalize('NFD')
    .replace(/\u0301/g, '')
    .normalize('NFC');

const isVowel = (sound: string | undefined): boolean => sound !== undefined && VOWELS.includes(sound);

/** One word in syllable signs. */
export function spell(word: string): string {
  const sounds = (flat(word).match(/sh|(?:ts|ch|[kpt])’|ts|ch|\p{L}|’/gu) ?? [])
    .map((sound) => NEAREST[sound] ?? sound)
    .filter(Boolean);
  let written = '';
  let vowel = sounds.find(isVowel) ?? 'a'; // the last one heard
  for (let i = 0; i < sounds.length; i++) {
    const consonant = isVowel(sounds[i]) || sounds[i] === '’' ? '' : sounds[i];
    if (!CONSONANTS.includes(consonant)) throw new Error(`No sign for the ${consonant} of ${word}`);
    if (!isVowel(sounds[i]) && isVowel(sounds[i + 1])) i++;
    if (isVowel(sounds[i])) vowel = sounds[i];
    written += signOf(consonant, vowel);
    while (isVowel(sounds[i]) && sounds[i + 1] === vowel) i++; // a long vowel is one sign
  }
  return written;
}

// What a text is made of.
const WORDS = /Tic-Tac-Toe|x-no’oj|[\p{L}’]+/u;
const NUMBERS = /\d+(?:,\d{3})*(?:\.\d+)?/;
const TOKENS = tokens({ mark: MARKS, formula: FORMULAS, word: WORDS, number: NUMBERS });

/** A word in glyphs, unless it is one of those that stay in Latin letters. */
function wordInGlyphs(word: string, kept: ReadonlySet<string>): string {
  if (word.split('-').every((part) => kept.has(part))) return word;
  // "JSONi’": a name with a Maya ending
  const name = [...kept].find((part) => /[A-Z]/.test(part) && part.length > 1 && word.startsWith(part));
  if (name) return name + spell(`’${word.slice(name.length)}`);
  return (SPOKEN[word] ?? word).split(' ').map(spell).join(' ');
}

/** The end of a sentence, unless it stands behind a sign of a formula. */
const STOPS = /(?<!\+ )[.!?…]+(?=[ “”)]|$|\n|<|\})|;/g;

/**
 * A text of the site in glyphs. `kept` are the words that stay in Latin letters: names and code, the
 * same ones as in the Persian text.
 */
export function toGlyphs(text: string, kept: ReadonlySet<string>): string {
  const lines = text
    .replaceAll('\u00ad', '') // where a word may divide in letters, a block of signs may not
    .replace(/^(\d+)\. /, '$1: '); // the number of a section
  return replaceTokens(lines, TOKENS, ({ word, number }, whole) => {
    if (word) return wordInGlyphs(word, kept);
    return number ? mayaNumber(Number(number.replaceAll(',', ''))) : whole;
  })
    .replace(/[¿¡]|, …(?= )/g, '')
    .replace(/ {2,}/g, ' ')
    .replace(STOPS, (_, at: number, whole: string) => (whole[at + 1] === ' ' ? ' ·' : ''))
    .replace(/ · ·/g, ' ·');
}
