// Modi, the running hand of the offices of Maharashtra and Goa until the 1950s. It has its letters in the order of
// Devanagari, and one sign each for both kinds of i and of u.
import { inOrder, LetterTable } from '../letterTable.ts';

const MODI = new LetterTable(
  'Modi',
  [
    ...inOrder('अआ', 0x11600),
    ...inOrder('ई', 0x11603),
    ...inOrder('उ', 0x11604),
    ...inOrder('ऋ', 0x11606),
    ...inOrder('एऐओऔ', 0x1160a),
    ...inOrder('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ', 0x1160e),
    ...inOrder('ा', 0x11630),
    ...inOrder('िु', 0x11632),
    ...inOrder('ृ', 0x11635),
    ...inOrder('ेैोौंः्', 0x11639),
    ['ऱ', '\u{11628}'],
    ['ॅ', '\u{11640}'],
    ['ँ', '\u{1163d}'],
  ],
  { इ: 'ई', ऊ: 'उ', 'ी': 'ि', 'ू': 'ु' },
);

/**
 * Letter by letter, as Devanagari is. The vowels of "bot" and "cat" are a letter and a sign above it, which comes first in
 * the text: fonts show a dotted circle otherwise.
 */
export const inModi = (devanagari: string): string =>
  devanagari.replace(/[\u0901-\u094d\u0972]+/gu, (word) =>
    MODI.spell(word.replaceAll('ॉ', 'ॅा').replaceAll('ऑ', 'आॅ').replaceAll('ॲ', 'अॅ')),
  );
