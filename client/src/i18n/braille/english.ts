// English in Unified English Braille, letter by letter (grade 1), as it is learned first.
import { brailled, inCells } from './cells.ts';
import { cell, inEnglishDigits } from './numbers.ts';

const LETTERS = inCells(
  'a 1, b 12, c 14, d 145, e 15, f 124, g 1245, h 125, i 24, j 245, k 13, l 123, m 134, n 1345, o 135, p 1234, q 12345, r 1235, s 234, t 2345, u 136, v 1236, w 2456, x 1346, y 13456, z 1356',
);
const MARKS = inCells(
  "; 23, : 25, . 256, ! 235, ? 236, ’ 3, ' 3, “ 236, ” 356, ( 5-126, ) 5-345, - 36, – 6-36, — 6-36, / 456-34, × 5-236, = 5-2356, + 5-235, ~ 4-35, < 4-126, > 4-345, % 46-356, … 256-256-256",
).set(',', cell('2'));
const CAPITAL = cell('6');
/** Before one of the first ten letters right after a number, which would read as a digit. */
const LETTER = cell('56');

/** A word with the sign of its capital, or with the one for a word in capitals. */
function word(letters: string): string {
  const written = [...letters.toLowerCase()].map((letter) => LETTERS.get(letter) ?? letter).join('');
  if (letters.length > 1 && letters === letters.toUpperCase()) return CAPITAL + CAPITAL + written;
  return /^[A-Z]/.test(letters) ? CAPITAL + written : written;
}

/** The marks of a sentence. */
const marked = (text: string): string => [...text].map((sign) => MARKS.get(sign) ?? sign).join('');

/** An English text in braille. */
export const inEnglishBraille = brailled((text) =>
  marked(inEnglishDigits(text.replace(/(?<=\d)(?=[a-j])/g, LETTER)).replace(/[A-Za-z]+/g, word)),
);
