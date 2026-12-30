// Maithili in the Newar script. In the valley of Kathmandu, where the Malla kings had Maithili songs and plays written,
// scribes used the letters they knew from their own language. They are those of Devanagari in other shapes.
import { inOrder, LetterTable } from '../letterTable.ts';

const NEWA = new LetterTable(
  'Newar',
  [
    ...inOrder('अआइईउऊऋ', 0x11400),
    ...inOrder('एऐओऔकखगघङ', 0x1140a),
    ...inOrder('चछजझञ', 0x11414),
    ...inOrder('टठडढणतथदधन', 0x1141a),
    ...inOrder('पफबभम', 0x11425),
    ...inOrder('यर', 0x1142b),
    ...inOrder('ल', 0x1142e),
    ...inOrder('वशषसहािीुूृ', 0x11430),
    ...inOrder('ेैोौ्ँंः़ऽ', 0x1143e),
    ['।', '\u{1144b}'],
    ['॰', '\u{1144f}'],
  ],
  // it has no signs for the vowels of "camera" and "bot"
  { ऑ: 'ओ', 'ॉ': 'ो', ऍ: 'ए', 'ॅ': 'े' },
);

/** A Maithili text in the Newar script. */
export const inNewa = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0901-\u094d।॰]+/gu, (word) => NEWA.spell(word))
    .normalize('NFC');
