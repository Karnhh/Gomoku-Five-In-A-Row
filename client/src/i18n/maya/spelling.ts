// Writes Yucatec Maya in Maya syllable signs, as scribes spelled words by their sound. A sign is a
// consonant and a vowel. A consonant at the end of a syllable takes the vowel before it, which stays
// silent: tuunich is tu-ni-chi. Long vowels and tones are not written, nor was there a sign for p’, whose
// words use those of p. Letters that Maya lacks take the nearest one: internet is i-ni-te-le-ne-te.
import { mayaNumber } from './numbers.ts';

/** In the order of font/build.py. */
const CONSONANTS = [
  '',
  'b',
  'ch',
  'ch’',
  'j',
  'k',
  'k’',
  'l',
  'm',
  'n',
  'p',
  's',
  't',
  't’',
  'ts',
  'ts’',
  'w',
  'x',
  'y',
];
const VOWELS = 'aeiou';
/** Unicode has no Maya syllables yet; these places in its Private Use Area are the site's own. */
const FIRST = 0xe100;

const NEAREST: Record<string, string> = {
  sh: 'x',
  d: 't',
  f: 'p',
  g: 'k',
  h: '',
  r: 'l',
  v: 'b',
  z: 's',
  ñ: 'n',
  'p’': 'p',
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
};

/** The sign of a syllable: signOf('ts’', 'o'). */
export const signOf = (consonant: string, vowel: string) =>
  String.fromCharCode(FIRST + CONSONANTS.indexOf(consonant) * VOWELS.length + VOWELS.indexOf(vowel));

/** All syllables with their signs, for the list in locales/yua-Maya.md. */
export const syllables = CONSONANTS.flatMap((c) => [...VOWELS].map((v) => [signOf(c, v), c + v] as const));

/** A word without its tones: "báaxal" → "baaxal". */
const flat = (word: string) =>
  word
    .toLowerCase()
    .normalize('NFD')
    .replace(/\u0301/g, '')
    .normalize('NFC');

/** One word in syllable signs. */
export function spell(word: string): string {
  const sounds = (flat(word).match(/sh|(?:ts|ch|[kpt])’|ts|ch|\p{L}|’/gu) ?? [])
    .map((sound) => NEAREST[sound] ?? sound)
    .filter(Boolean);
  const isVowel = (sound?: string) => !!sound && VOWELS.includes(sound);
  let out = '';
  let vowel = sounds.find(isVowel) ?? 'a'; // the last one heard
  for (let i = 0; i < sounds.length; i++) {
    const consonant = isVowel(sounds[i]) || sounds[i] === '’' ? '' : sounds[i];
    if (!isVowel(sounds[i]) && isVowel(sounds[i + 1])) i++;
    if (isVowel(sounds[i])) vowel = sounds[i];
    out += signOf(consonant, vowel);
    while (isVowel(sounds[i]) && sounds[i + 1] === vowel) i++; // a long vowel is one sign
  }
  return out;
}

/** Marks of a message, which stay: values, choices and bold words. */
const MARKS = /\{\w+, (?:plural|select),|(?:=\d+|other|yes) \{|\{\w+\}|<\/?b>|[{}#]/;
/** Formulas, coordinates and names of files, which stay too. */
const FORMULAS =
  /[\p{L}\d().^/]*[⁰¹²³⁴-⁹₀-₉ᵐₙ][\p{L}\d().^/⁰¹²³⁴-⁹₀-₉ᵐₙ]*|O\([^)]*\)+|\d[\d.]* × (?=10[⁰¹²³⁴-⁹])|\b[bmk] [=≤] \d+|[A-Z]\d+|A–O|\[y, x\]|(?:[a-z]+-)+\d[\d.]*(?:-[a-z]+)*|\d\.\d-[a-z-]+|\/api[\w/]*/u;
const WORDS = /Tic-Tac-Toe|x-no’oj|[\p{L}’]+/u;
const NUMBERS = /\d[\d,]*(?:\.\d+)?/;
const TOKENS = new RegExp([MARKS, FORMULAS, WORDS, NUMBERS].map((r) => `(${r.source})`).join('|'), 'gu');

/**
 * A text of the site in glyphs. `kept` are the words that stay in Latin letters: names and code, the
 * same ones as in the Persian text.
 */
export function toGlyphs(text: string, kept: ReadonlySet<string>): string {
  return text
    .replace(/^(\d+)\. /, '$1: ') // the number of a section
    .replace(TOKENS, (all, mark, formula, word, number) => {
      if (mark || formula) return all;
      if (number) return mayaNumber(Number(number.replaceAll(',', '')));
      if (kept.has(word)) return word;
      // "JSONi’": a name with a Maya ending
      const name = [...kept].find((k) => /[A-Z]/.test(k) && k.length > 1 && word.startsWith(k));
      if (name) return name + spell('’' + word.slice(name.length));
      return (SPOKEN[word] ?? word).split(' ').map(spell).join(' ');
    })
    .replace(/[¿¡]|, …(?= )/g, '')
    .replace(/ {2,}/g, ' ')
    .replace(/[.!?…]+(?=[ “”)]|$|\n|<|\})|;/g, (_, at, whole: string) => (/^[ ]/.test(whole.slice(at + 1)) ? ' ·' : ''))
    .replace(/ · ·/g, ' ·');
}
