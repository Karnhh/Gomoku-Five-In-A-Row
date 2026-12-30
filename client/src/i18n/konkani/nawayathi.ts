// Konkani in the Arabic letters of the Nawayaths, the Muslims of Bhatkal and the coast around it. The letters are
// those of Urdu; the table is that of the article on Konkani alphabets. It has no letters of their own for ण and ळ.
import type { Syllable } from '../devanagari/syllables.ts';
import { turned } from '../rightToLeft.ts';
import { spoken, WORD } from './speech.ts';

/** Breath behind another consonant. */
const BREATH = 'ھ';
// prettier-ignore
const CONSONANTS: Record<string, string> = {
  क: 'ک', ख: 'کھ', ग: 'گ', घ: 'گھ', च: 'چ', छ: 'چھ', ज: 'ج', झ: 'جھ', ञ: 'ن',
  ट: 'ٹ', ठ: 'ٹھ', ड: 'ڈ', ढ: 'ڈھ', ण: 'ن', त: 'ت', थ: 'تھ', द: 'د', ध: 'دھ', न: 'ن',
  प: 'پ', फ: 'پھ', ब: 'ب', भ: 'بھ', म: 'م', य: 'ی', र: 'ر', ऱ: 'ر', ल: 'ل', व: 'و',
  श: 'ش', ष: 'ش', स: 'س', ह: 'ہ', ळ: 'ل',
};
/** Behind a consonant. A short i and u are marks over and under it. */
// prettier-ignore
const VOWELS: Record<string, string> = {
  '': '', 'ा': 'ا', 'ि': '\u0650', 'ी': 'ی', 'ु': '\u064f', 'ू': 'و', 'ृ': 'ر\u064f', 'ॅ': 'ی',
  'े': 'ی', 'ै': 'ی', 'ॉ': 'ا', 'ो': 'و', 'ौ': 'و',
};
/** At the start of a word an alif carries the vowel, inside it a hamza does. */
const FIRST: Record<string, string> = { '': 'ا', 'ा': 'آ', 'ॅ': 'ا', 'ॉ': 'آ' };
const CARRIED = 'ئ';

/** Consonants with nothing between them. The same one twice has a mark instead. */
const cluster = (consonants: string): string =>
  [...consonants.replaceAll('्', '')]
    .map((letter, i) => (i && letter === 'ह' ? BREATH : CONSONANTS[letter]))
    .join('')
    .replace(/(.)\1/g, '$1\u0651');

/** One syllable, by its place in the word. */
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

/** A Konkani text in Arabic letters. */
export const inNawayathi = (text: string): string => turned(text).replace(WORD, wordOf);
