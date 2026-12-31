// Maithili in Tirhuta, its own script, in which it was written until the 20th century and which is taught again today.
// It has the letters of Devanagari.
import { inOrder, LetterTable } from '../letterTable.ts';

const TIRHUTA = new LetterTable(
  'Tirhuta',
  [
    ...inOrder('अआइईउऊऋ', 0x11481),
    ...inOrder('एऐओऔकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहािीुूृ', 0x1148b),
    ...inOrder('े', 0x114b9),
    ...inOrder('ैो', 0x114bb),
    ...inOrder('ौँंः़्ऽ', 0x114be),
  ],
  // it has no signs for the vowels of "camera" and "bot"
  { ऑ: 'ओ', 'ॉ': 'ो', ऍ: 'ए', 'ॅ': 'े' },
);

/** A Maithili text in Tirhuta. */
export const inTirhuta = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0901-\u094d]+/gu, (word) => TIRHUTA.spell(word))
    .normalize('NFC');
