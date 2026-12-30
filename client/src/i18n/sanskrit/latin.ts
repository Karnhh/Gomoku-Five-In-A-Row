// Sanskrit in Latin letters with the marks that scholars and teachers of yoga use (IAST). It has no capitals.
import { inRows } from '../letterTable.ts';

const CONSONANTS = inRows(
  'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह ळ',
  'k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v ś ṣ s h ḷ',
);
const LETTERS = inRows('अ आ इ ई उ ऊ ऋ ॠ ऌ ए ऐ ओ औ', 'a ā i ī u ū ṛ ṝ ḷ e ai o au');
const VOWELS = inRows('ा ि ी ु ू ृ ॄ ॢ े ै ो ौ ्', 'ā i ī u ū ṛ ṝ ḷ e ai o au -').set('्', '');
const SIGNS = inRows('ं ः ँ ऽ । ॥ ॐ', 'ṃ ḥ m̐ ’ . . oṃ');
/** The dot of loans. */
const DOT = '़';
const ZERO = '०'.charCodeAt(0);

const SYLLABLE = new RegExp(`([क-हळ])${DOT}?([ा-ौॢॄ्]?)`, 'gu');

export const inLatin = (text: string): string =>
  text
    .normalize('NFD')
    .replace(
      SYLLABLE,
      (_, consonant: string, vowel: string) => CONSONANTS.get(consonant)! + (vowel ? VOWELS.get(vowel)! : 'a'),
    )
    .replace(/[ऀ-९]/gu, (sign) => {
      if (/[०-९]/.test(sign)) return String(sign.charCodeAt(0) - ZERO);
      const written = LETTERS.get(sign) ?? SIGNS.get(sign);
      if (written === undefined) throw new Error(`No Latin letter for ${sign} in "${text}"`);
      return written;
    })
    .normalize('NFC');
