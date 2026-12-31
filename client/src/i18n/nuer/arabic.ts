// Nuer in Arabic letters. In the 1950s the Sudan wrote schoolbooks for its south in them, Nuer among nine languages; one
// of the two authors, Yusuf al-Khalifa Abu Bakr, later set the signs of the vowels that Arabic lacks for all of Africa.
// They are used here. A breathy vowel, which Latin letters underline, has the sign of the clear one.
import { spelledWords } from '../spelledWords.ts';
import { turned } from '../rightToLeft.ts';

// prettier-ignore
const CONSONANTS: Record<string, string> = {
  b: 'ب', c: 'چ', d: 'د', dh: 'ذ', g: 'گ', ɣ: 'غ', h: 'ه', j: 'ج', k: 'ك', l: 'ل', m: 'م', n: 'ن', nh: 'نه',
  ny: 'ݧ', ŋ: 'ڠ', p: 'پ', r: 'ر', t: 'ت', th: 'ث', w: 'و', y: 'ي',
  // in words from other languages only
  f: 'ف', q: 'ق', s: 'س', v: 'ڤ', x: 'كس', z: 'ز',
};
/** The sign on the letter before, and the letter that makes it long or leads over to another vowel. */
// prettier-ignore
const VOWELS: Record<string, readonly [sign: string, long: string]> = {
  a: ['َ', 'ا'], ä: ['ٗ', 'ا'], e: ['ٕ', 'ي'], ɛ: ['ٖ', 'ي'], i: ['ِ', 'ي'], o: ['ٓ', 'و'], ɔ: ['ٔ', 'و'],
  u: ['ُ', 'و'],
};
const NO_VOWEL = 'ْ';
/** How words from English are said. */
// prettier-ignore
const SAID: Record<string, string> = {
  tic: 'tik', tac: 'tak', toe: 'to', chess: 'cɛs', mouse: 'maus', zoom: 'zum', key: 'ki',
};
/** What is one sound. */
const LETTER = /[dtn]h|ny|\p{L}/gu;

/** Leaves the line below a breathy vowel out, and the dots above, but for ä, which is a vowel of its own. */
const plain = (word: string): string =>
  word
    .toLowerCase()
    .normalize('NFD')
    .replace(/a\u0331?\u0308/g, 'ä')
    .replace(/(?!ä)(\p{L})[\u0300-\u036f]+/gu, '$1')
    .normalize('NFC');

/** One word. */
function inSigns(word: string): string {
  const written = plain(word);
  const letters = (SAID[written] ?? written).match(LETTER) ?? [];
  return letters
    .map((letter, i) => {
      const [before, next] = [letters[i - 1], letters[i + 1]];
      if (letter in VOWELS) {
        const [sign, long] = VOWELS[letter];
        if (letter === before) return long;
        if (before in VOWELS) return VOWELS[before][1] + sign;
        return (before ? '' : 'ا') + sign;
      }
      if (!(letter in CONSONANTS)) throw new Error(`No Arabic letter for ${letter} in "${word}"`);
      return CONSONANTS[letter] + (next in CONSONANTS ? NO_VOWEL : '');
    })
    .join('');
}

/** "min" is a word here: "what". */
const spelled = spelledWords('(?:\\w[\\u0300-\\u036f]*)+', inSigns, 'AI|schema|IP address', 'ms|px|s');

/** A Nuer text in Arabic letters. */
export const inArabic = (text: string): string => turned(spelled(text.normalize('NFD'))).normalize('NFC');
