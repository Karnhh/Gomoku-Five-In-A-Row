// Punjabi in Mahajani, the letters in which merchants of the Punjab kept their books until the 20th century. Like the
// other scripts called "clipped" it writes consonants only, and a vowel where a word begins with it. There is no y: an
// i or a j stands for it. Two words are the same if their consonants are.
import { inOrder, LetterTable } from '../letterTable.ts';
import { GURMUKHI_WORD } from './words.ts';

const MAHAJANI = new LetterTable(
  'Mahajani',
  inOrder('ਅਇਉਏਓਕਖਗਘਚਛਜਝਞਟਠਡਢਣਤਥਦਧਨਪਫਬਭਮਰਲਵਸਹੜ', 0x11150),
  // written with the letter of another sound
  { ਆ: 'ਅ', ਐ: 'ਏ', ਔ: 'ਓ', ਈ: 'ਇ', ਊ: 'ਉ', ਯ: 'ਜ', ਙ: 'ਗ' },
);
/** Signs over, under and beside a letter. */
const UNWRITTEN = /[ਁਂਃ਼ਾ-੍ੰੱ]/g;

/** A vowel behind another letter is heard, not written. */
const INNER_VOWEL = /(?<=.)[ਅ-ਔ]/gu;

/** A Punjabi text in Mahajani. */
export const inMahajani = (text: string): string =>
  text
    .normalize('NFD')
    .replace(GURMUKHI_WORD, (word) => MAHAJANI.spell(word.replace(UNWRITTEN, '').replace(INNER_VOWEL, '')))
    .normalize('NFC');
