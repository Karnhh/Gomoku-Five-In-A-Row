// Sanskrit in Latin letters with the marks that scholars and teachers of yoga use (IAST). It has no capitals.
import { inRows, signFor } from '../letterTable.ts';
import { digitsFrom } from '../signs.ts';

const CONSONANTS = inRows(
  'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह ळ',
  'k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v ś ṣ s h ḷ',
);
/** What is not part of a syllable with a consonant: vowels at the start of a word, and marks. */
const OTHERS = inRows('अ आ इ ई उ ऊ ऋ ॠ ऌ ए ऐ ओ औ ं ः ँ ऽ । ॥ ॐ', 'a ā i ī u ū ṛ ṝ ḷ e ai o au ṃ ḥ m̐ ’ . . oṃ');
/** The signs of the vowels behind a consonant, and the one that takes the vowel away. */
const VOWELS = inRows('ा ि ी ु ू ृ ॄ ॢ े ै ो ौ ्', 'ā i ī u ū ṛ ṝ ḷ e ai o au -').set('्', '');
/** The dot of loans. */
const DOT = '़';
const digits = digitsFrom('०');

/** A consonant with its sign. */
const SYLLABLE = new RegExp(`([क-हळ])${DOT}?([ा-ौॢॄ्]?)`, 'gu');

/** A Sanskrit text in Latin letters. */
export const inLatin = (text: string): string =>
  digits(text)
    .normalize('NFD')
    .replace(
      SYLLABLE,
      (_, consonant: string, vowel: string) => signFor(consonant, CONSONANTS) + (vowel ? signFor(vowel, VOWELS) : 'a'),
    )
    .replace(/[ऀ-।॥]/gu, (sign) => signFor(sign, OTHERS))
    .normalize('NFC');
