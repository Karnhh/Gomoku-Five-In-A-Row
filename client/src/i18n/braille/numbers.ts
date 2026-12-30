// Numbers in braille. The page needs these; everything else in this folder only writes the files of locales/.
import type { NumberWriter } from '../ownNumbers.ts';

/** The first cell in Unicode. Each dot adds twice as much as the one before it. */
const NO_DOTS = 0x2800;

/** The cell in which these dots are raised: 125 is ⠓. */
export const cell = (dots: string): string =>
  String.fromCharCode(NO_DOTS + [...dots].reduce((sum, dot) => sum + 2 ** (Number(dot) - 1), 0));

/** Cells one after the other: "6-1345" is ⠠⠝. */
export const cells = (row: string): string => row.split('-').map(cell).join('');

/** The sign in front of a number. */
const NUMBER = cell('3456');
/** The first ten letters after the sign of a number. */
const DIGITS = '⠚⠁⠃⠉⠙⠑⠋⠛⠓⠊';

/** Writes numbers with the points and commas of a language. */
export const inDigits =
  (point: string, comma: string) =>
  (text: string): string =>
    text.replace(/\d+(?:[.,]\d+)*/g, (number) => {
      const written = number.replace(/\d/g, (digit) => DIGITS[Number(digit)]);
      return NUMBER + written.replaceAll('.', point).replaceAll(',', comma);
    });

// Numbers in a text, by the marks of each language.
export const inEnglishDigits = inDigits(cell('256'), cell('2'));
export const inThaiDigits = inDigits(cells('46'), cell('3'));

/** A number the way the page shows it. */
const numberIn =
  (inBraille: (text: string) => string): NumberWriter =>
  (value, decimals) => {
    const options = { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
    return inBraille(new Intl.NumberFormat('en-US', options).format(value)).replace('-', cell('36'));
  };

// The same for a number by itself.
export const englishBrailleNumber = numberIn(inEnglishDigits);
export const thaiBrailleNumber = numberIn(inThaiDigits);
