// Numbers in cuneiform. Both languages count in sixties up to 60: 15 is a ten and five ones. Above that
// Sumerian goes on in sixties and Akkadian in hundreds and thousands, each with signs of its own.
import { parts } from '../egyptian/numbers.ts';

const char = String.fromCodePoint;
const ONES = ['', '𒁹', '𒈫', ...Array.from({ length: 7 }, (_, i) => char(0x12408 + i))];
const TENS = ['', '𒌋', '𒎙', '𒌍', '𒐏', '𒐐'];
/** Unicode has a sign for each count of a Sumerian unit. */
const UNITS: [value: number, signs: string[]][] = [
  [36_000, ['𒐬', '𒐭', '𒐮', '𒐰', '𒐱']],
  [3_600, ['𒊹', '𒐣', '𒐤', '𒐦', '𒐧', '𒐨', '𒐩', '𒐪', '𒐫']],
  [600, ['𒐞', '𒐟', '𒐠', '𒐡', '𒐢']],
  [60, Array.from({ length: 9 }, (_, i) => char(0x12415 + i))],
];
/** "The great 3,600": 60 times 3,600. */
const GREAT_SHAR = 216_000;
const GREAT_SHAR_SIGN = '𒐲';
/** "Not": there is nothing to count. */
const NOTHING = '𒉡';
const HALF = '𒈦';
const THIRD = '𒑚';
const SPACE = '\u00a0';

const below60 = (n: number) => TENS[Math.floor(n / 10)] + ONES[n % 10];

function sumerianWhole(n: number): string {
  const great = Math.floor(n / GREAT_SHAR);
  let rest = n % GREAT_SHAR;
  // before the sign stands how often, and a space, or the numbers would run together
  let out = great ? (great > 1 ? sumerianWhole(great) + SPACE : '') + GREAT_SHAR_SIGN + (rest ? SPACE : '') : '';
  for (const [value, signs] of UNITS) {
    const count = Math.floor(rest / value);
    if (count) out += signs[count - 1];
    rest %= value;
  }
  return out + below60(rest);
}

function akkadianWhole(n: number): string {
  const thousands = Math.floor(n / 1_000);
  const hundreds = Math.floor(n / 100) % 10;
  const rest = n % 100;
  return (
    (thousands ? `${akkadianWhole(thousands)}𒇷𒅎` : '') + // li-im, "thousand"
    (hundreds ? `${ONES[hundreds]}𒈨` : '') + // me, "hundred"
    (rest >= 60 ? UNITS[3][1][0] + below60(rest - 60) : below60(rest))
  );
}

/**
 * Fractions are a sum of parts, as in Egypt: "igi 5 ĝal" is 1/5; a half and a third have signs. They are
 * rounded to hundredths, or to tenths if no three parts make them up.
 */
function write(n: number, decimals: number, whole: (n: number) => string): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return `−${write(-n, decimals, whole)}`;
  const places = Math.min(decimals, 2);
  const hundredths = Math.round(Number(n.toFixed(places)) * 100);
  if (!hundredths) return NOTHING;
  const top = hundredths % 100;
  if (!top) return whole(hundredths / 100);
  const fraction = parts(top, 100);
  if (!fraction) return write(n, 1, whole);
  return (
    (hundredths > 100 ? whole(Math.floor(hundredths / 100)) : '') +
    fraction.map((part) => (part === 2 ? HALF : part === 3 ? THIRD : `𒅆${whole(part)}𒅅`)).join('')
  );
}

/** The number as Sumerian scribes wrote it. */
export const sumerianNumber = (n: number, decimals = 2): string => write(n, decimals, sumerianWhole);
/** The number as Babylonian and Assyrian scribes wrote it. */
export const akkadianNumber = (n: number, decimals = 2): string => write(n, decimals, akkadianWhole);
