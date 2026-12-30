// Numbers in braille. The page needs these; everything else in this folder only writes the files of locales/.

/** The cell in which these dots are raised: 125 is ⠓. */
export const cell = (dots: string): string =>
  String.fromCharCode(0x2800 + [...dots].reduce((sum, dot) => sum + 2 ** (Number(dot) - 1), 0));

/** Cells one after the other: "6-1345" is ⠠⠝. */
export const cells = (row: string): string => row.split('-').map(cell).join('');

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

export const inEnglishDigits = inDigits(cell('256'), cell('2'));
export const inThaiDigits = inDigits(cells('46'), cell('3'));

/** A number the way the page shows it. */
const numberIn =
  (inBraille: (text: string) => string) =>
  (n: number, decimals?: number): string => {
    const options = { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
    return inBraille(new Intl.NumberFormat('en-US', options).format(n)).replace('-', cell('36'));
  };

export const englishBrailleNumber = numberIn(inEnglishDigits);
export const thaiBrailleNumber = numberIn(inThaiDigits);
