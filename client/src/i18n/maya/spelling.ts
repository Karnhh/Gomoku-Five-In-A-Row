// Writes Yucatec Maya in Maya syllable signs, as scribes spelled words by their sound. A sign is a
// consonant and a vowel. A consonant at the end of a syllable takes the vowel before it, which stays
// silent: tuunich is tu-ni-chi. Long vowels and tones are not written, nor was there a sign for p’, whose
// words use those of p. Letters that Maya lacks take the nearest one: internet is i-ni-te-le-ne-te.
import { mayaNumber } from './numbers.ts';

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

/**
 * The sign of a syllable. Unicode has no Maya syllables yet, so the texts have them in full-width Latin
 * letters, which the site's font draws as signs. Where that font is missing (the title of a browser tab, a
 * screen reader, an editor) they can still be read: ｔｕｎｉｃｈｉ.
 */
export const signOf = (consonant: string, vowel: string) =>
  [...(consonant + vowel)].map((c) => (c === '’' ? 'ʼ' : String.fromCharCode(c.charCodeAt(0) + 0xfee0))).join('');

/** All syllables. */
export const syllables = CONSONANTS.flatMap((c) => [...VOWELS].map((v) => [c, v] as const));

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
    if (!CONSONANTS.includes(consonant)) throw new Error(`No sign for the ${consonant} of ${word}`);
    if (!isVowel(sounds[i]) && isVowel(sounds[i + 1])) i++;
    if (isVowel(sounds[i])) vowel = sounds[i];
    out += signOf(consonant, vowel);
    while (isVowel(sounds[i]) && sounds[i + 1] === vowel) i++; // a long vowel is one sign
  }
  return out;
}

/** Marks of a message, which stay: values, choices and bold words. */
const MARKS = /\{\w+, (?:plural|select),|(?:=\d+|other|yes) \{|\{\w+\}|<\/?b>|[{}#]/;
/** Formulas, coordinates, names of files, and characters to type (0 and 1 in a room code, ⌘⇧4), which stay too. */
const FORMULAS =
  /[\p{L}\d().^/]*[⁰¹²³⁴-⁹₀-₉ᵐₙ][\p{L}\d().^/⁰¹²³⁴-⁹₀-₉ᵐₙ]*|O\([^)]*\)+|\d[\d.]* × (?=10[⁰¹²³⁴-⁹])|\b[bmk] [=≤] \d+|[A-Z]\d+|A–O|\[y, x\]|\b0, O, 1\b|⌘\S+|(?:[a-z]+-)+\d[\d.]*(?:-[a-z]+)*|\d\.\d-[a-z-]+|\/api[\w/]*/u;
const WORDS = /Tic-Tac-Toe|x-no’oj|[\p{L}’]+/u;
const NUMBERS = /\d+(?:,\d{3})*(?:\.\d+)?/;
const TOKENS = new RegExp([MARKS, FORMULAS, WORDS, NUMBERS].map((r) => `(${r.source})`).join('|'), 'gu');

/**
 * A text of the site in glyphs. `kept` are the words that stay in Latin letters: names and code, the
 * same ones as in the Persian text.
 */
export function toGlyphs(text: string, kept: ReadonlySet<string>): string {
  return text
    .replaceAll('\u00ad', '') // where a word may divide in letters, a block of signs may not
    .replace(/^(\d+)\. /, '$1: ') // the number of a section
    .replace(TOKENS, (all, mark, formula, word, number) => {
      if (mark || formula) return all;
      if (number) return mayaNumber(Number(number.replaceAll(',', '')));
      if (word.split('-').every((part: string) => kept.has(part))) return word;
      // "JSONi’": a name with a Maya ending
      const name = [...kept].find((k) => /[A-Z]/.test(k) && k.length > 1 && word.startsWith(k));
      if (name) return name + spell('’' + word.slice(name.length));
      return (SPOKEN[word] ?? word).split(' ').map(spell).join(' ');
    })
    .replace(/[¿¡]|, …(?= )/g, '')
    .replace(/ {2,}/g, ' ')
    .replace(/(?<!\+ )[.!?…]+(?=[ “”)]|$|\n|<|\})|;/g, (_, at, whole: string) =>
      /^[ ]/.test(whole.slice(at + 1)) ? ' ·' : '',
    )
    .replace(/ · ·/g, ' ·');
}
