// Gujarati in Khojki, the script of the Ismaili communities of Sindh and Gujarat. Their hymns, many of them in Gujarati,
// were copied in it from the 16th century on and printed in Bombay until the 1920s.
import { inOrder, LetterTable } from '../letterTable.ts';
import { FULL_STOP } from '../pointed.ts';

/** The sign that takes the vowel away. */
const SILENT = '\u{11235}';
const KHOJKI = new LetterTable(
  'Khojki',
  [
    ...inOrder('અઆઇઉએઐઓઔ', 0x11200),
    ...inOrder('કખગ', 0x11208),
    ...inOrder('ઘઙચછજ', 0x1120c),
    ...inOrder('ઞટઠડઢણતથદ', 0x11213),
    ...inOrder('ધનપફબ', 0x1121d),
    ...inOrder('ભમયરલવસહળાિીુ', 0x11223),
    ...inOrder('ેૈોૌં', 0x11230),
    ['્', SILENT],
    // it has no letter of its own for these sounds
    ['ઝ', `\u{11210}${SILENT}\u{1122a}`],
    ['ઋ', '\u{11226}\u{1122d}'],
    ['ૃ', `${SILENT}\u{11226}\u{1122d}`],
    ['ઃ', ''],
  ],
  // one letter for two that sound alike, or nearly so
  { ઈ: 'ઇ', ઊ: 'ઉ', 'ૂ': 'ુ', શ: 'સ', ષ: 'સ', ઑ: 'ઓ', 'ૉ': 'ો', ઍ: 'એ', 'ૅ': 'ે' },
);
const TWICE = '\u{11237}';
/** What ends a sentence. */
const STOP = '\u{11238}';
/** Two of the same consonant are one with the sign for a doubled one, which was taken from Arabic. */
const DOUBLED = new RegExp(`(\\p{Lo})${SILENT}\\1`, 'gu');

/** A Gujarati text in Khojki. */
export const inKhojki = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/[\u0a81-\u0acd]+/gu, (word) => KHOJKI.spell(word))
    .replace(DOUBLED, `$1${TWICE}`)
    .replace(FULL_STOP, STOP);
