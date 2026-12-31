// Bhojpuri in Kaithi, the hand of the scribes, in which Bihar wrote its letters, accounts and court papers until the
// 20th century. It has the letters of Devanagari without the line above them.
import { inOrder, LetterTable } from '../letterTable.ts';

/** The dot of loans. */
const DOT = '़';
const KAITHI = new LetterTable(
  'Kaithi',
  [
    ...inOrder('ँंःअआइईउऊएऐओऔकखगघङचछजझञटठड', 0x11080),
    ...inOrder('ढ', 0x1109b),
    ...inOrder('णतथदधनपफबभमयरलवशषसह', 0x1109d),
    ...inOrder('ािीुूेैोौ्', 0x110b0),
    [DOT, '\u{110ba}'],
    ['।', '\u{110c0}'],
  ],
  // it has no signs for the o of "bot"
  { ऑ: 'ओ', 'ॉ': 'ो' },
);

/** A Bhojpuri text in Kaithi. */
export const inKaithi = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[ऀ-।]+/gu, (word) => KAITHI.spell(word.replaceAll('ृ', '्रि')))
    .normalize('NFC');
