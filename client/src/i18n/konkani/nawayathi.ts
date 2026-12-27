// Konkani in the Arabic letters of the Nawayaths, the Muslims of Bhatkal and the coast around it. The letters are
// those of Urdu; the table is that of the article on Konkani alphabets. It has no letters of their own for ण and ळ.
import { turned } from '../rightToLeft.ts';
import { WORD } from './romi.ts';
import type { Syllable } from '../devanagari/syllables.ts';
import { spoken } from './speech.ts';

const H = 'ھ'; // breath behind another consonant
const CONSONANTS: Record<string, string> = {
  ...{ क: 'ک', ख: 'ک' + H, ग: 'گ', घ: 'گ' + H, च: 'چ', छ: 'چ' + H, ज: 'ج', झ: 'ج' + H, ञ: 'ن' },
  ...{ ट: 'ٹ', ठ: 'ٹ' + H, ड: 'ڈ', ढ: 'ڈ' + H, ण: 'ن', त: 'ت', थ: 'ت' + H, द: 'د', ध: 'د' + H, न: 'ن' },
  ...{ प: 'پ', फ: 'پ' + H, ब: 'ب', भ: 'ب' + H, म: 'م', य: 'ی', र: 'ر', ऱ: 'ر', ल: 'ل', व: 'و' },
  ...{ श: 'ش', ष: 'ش', स: 'س', ह: 'ہ', ळ: 'ل' },
};
/** Behind a consonant. A short i and u are marks over and under it. */
const VOWELS: Record<string, string> = {
  ...{ '': '', 'ा': 'ا', 'ि': '\u0650', 'ी': 'ی', 'ु': '\u064f', 'ू': 'و', 'ृ': 'ر\u064f', 'ॅ': 'ی' },
  ...{ 'े': 'ی', 'ै': 'ی', 'ॉ': 'ا', 'ो': 'و', 'ौ': 'و' },
};
/** At the start of a word an alif carries the vowel, inside it a hamza does. */
const FIRST: Record<string, string> = { '': 'ا', 'ा': 'آ', 'ॅ': 'ا', 'ॉ': 'آ' };
const CARRIED = 'ئ';

const cluster = (consonants: string): string =>
  [...consonants.replaceAll('्', '')]
    .map((letter, i) => (i && letter === 'ह' ? H : CONSONANTS[letter]))
    .join('')
    .replace(/(.)\1/g, '$1\u0651');

function written({ consonants, vowel, nasal }: Syllable, i: number, { length }: { length: number }): string {
  const dot = nasal ? 'ن' : '';
  if (vowel === null) return cluster(consonants);
  if (!consonants) return (i ? CARRIED + VOWELS[vowel] : (FIRST[vowel] ?? `ا${VOWELS[vowel]}`)) + dot;
  const isLast = i === length - 1;
  return cluster(consonants) + (isLast && !nasal && /[ेै]/.test(vowel) ? 'ے' : VOWELS[vowel]) + dot;
}

/** "हांव", I, is "ہانؤ". */
const wordOf = (word: string): string =>
  spoken(word)
    .map(written)
    .join('')
    .replace(/نو$/, word.endsWith('ंव') ? 'نؤ' : '$&');

export const inNawayathi = (text: string): string => turned(text).replace(WORD, wordOf);
