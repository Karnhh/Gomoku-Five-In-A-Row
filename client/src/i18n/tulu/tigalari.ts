// Tulu in its own script, Tigalari, which is taught again around Mangaluru. Its texts are those in Kannada letters. The
// font tulu-font draws it, since devices have none.
import { inOrder, LetterTable } from '../letterTable.ts';

/** The mark of a consonant without a vowel, the one that joins two consonants, and an r on top of another letter. */
const VIRAMA = '್';
const CONJOINER = '\u{113d0}';
const REPHA = '\u{113d1}';
const TIGALARI = new LetterTable(
  'Tigalari',
  [
    ...inOrder('ಅಆಇಈಉಊಋ', 0x11380),
    ['ಏ', '\u{1138b}'],
    ['ಐ', '\u{1138e}'],
    ...inOrder('ಓಔ', 0x11390),
    ...inOrder('ಕಖಗಘಙಚಛಜಝಞಟಠಡಢಣತಥದಧನಪಫಬಭಮಯರಲವಶಷಸಹಳ', 0x11392),
    ...inOrder('ಾಿೀುೂೃ', 0x113b8),
    ['ೇ', '\u{113c2}'],
    ['ೈ', '\u{113c5}'],
    ...inOrder('ೋೌ', 0x113c7),
    ['ಂ', '\u{113cc}'],
    ['ಃ', '\u{113cd}'],
    [VIRAMA, '\u{113ce}'],
    [CONJOINER, CONJOINER],
    [REPHA, REPHA],
  ],
  // it has one sign each for the short and the long e and o
  { ಎ: 'ಏ', ಒ: 'ಓ', 'ೆ': 'ೇ', 'ೊ': 'ೋ' },
);
/** A consonant that another one follows joins it; the last one of a word keeps its mark, which is a vowel in Tulu. */
const JOINED = new RegExp(`${VIRAMA}(?=[ಕ-ಹ])`, 'gu');

/** A Tulu text in Tigalari. */
export const inTigalari = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/[\u0c82-\u0ccd]+/gu, (word) =>
      TIGALARI.spell(word.replace(JOINED, CONJOINER).replaceAll(`ರ${CONJOINER}`, REPHA)),
    )
    .replaceAll('\u200c', '');
