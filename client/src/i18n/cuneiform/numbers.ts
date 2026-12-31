// Numbers in cuneiform. Both languages count in sixties up to 60: 15 is a ten and five ones. Above that
// Sumerian goes on in sixties and Akkadian in hundreds and thousands, each with signs of its own.
import type { NumberWriter } from '../ownNumbers.ts';
import { numberWithParts } from '../partFractions.ts';

/** So many signs that follow each other in Unicode. */
const signsFrom = (first: number, count: number): string[] =>
  Array.from({ length: count }, (_, i) => String.fromCodePoint(first + i));

/** 1–9 and 10, 20, … 50, by their count. */
const ONES = ['', '𒁹', '𒈫', ...signsFrom(0x12408, 7)];
const TENS = ['', '𒌋', '𒎙', '𒌍', '𒐏', '𒐐'];
const SIXTY = 60;
/** 60, 120, … 540. */
const SIXTIES = signsFrom(0x12415, 9);
/** Unicode has a sign for each count of a Sumerian unit. */
const UNITS: readonly (readonly [value: number, signs: readonly string[]])[] = [
  [36_000, ['𒐬', '𒐭', '𒐮', '𒐰', '𒐱']],
  [3_600, ['𒊹', '𒐣', '𒐤', '𒐦', '𒐧', '𒐨', '𒐩', '𒐪', '𒐫']],
  [600, ['𒐞', '𒐟', '𒐠', '𒐡', '𒐢']],
  [SIXTY, SIXTIES],
];
/** "The great 3,600": 60 times 3,600. */
const GREAT_SHAR = { value: 216_000, sign: '𒐲' };
/** "Not": there is nothing to count. */
const NOTHING = '𒉡';
// A half and a third.
const HALF = '𒈦';
const THIRD = '𒑚';
/** Parts a count from its unit; no line breaks there. */
const SPACE = '\u00a0';
/** li-im, "thousand", and me, "hundred". */
const THOUSAND = '𒇷𒅎';
const HUNDRED = '𒈨';

const below60 = (count: number): string => TENS[Math.floor(count / 10)] + ONES[count % 10];

/** Before the sign stands how often, and a space, or the numbers would run together. */
function greatShars(count: number, isEnd: boolean): string {
  if (!count) return '';
  return (count > 1 ? sumerianWhole(count) + SPACE : '') + GREAT_SHAR.sign + (isEnd ? '' : SPACE);
}

/** The largest unit first. */
function sumerianWhole(total: number): string {
  let rest = total % GREAT_SHAR.value;
  let written = greatShars(Math.floor(total / GREAT_SHAR.value), rest === 0);
  for (const [value, signs] of UNITS) {
    const count = Math.floor(rest / value);
    if (count) written += signs[count - 1];
    rest %= value;
  }
  return written + below60(rest);
}

/** Thousands, which may be counted in thousands again, hundreds, and the rest in sixties. */
function akkadianWhole(total: number): string {
  const thousands = Math.floor(total / 1_000);
  const hundreds = Math.floor(total / 100) % 10;
  const rest = total % 100;
  return (
    (thousands ? akkadianWhole(thousands) + THOUSAND : '') +
    (hundreds ? ONES[hundreds] + HUNDRED : '') +
    (rest >= SIXTY ? SIXTIES[0] + below60(rest - SIXTY) : below60(rest))
  );
}

/** As in Egypt, a fraction is a sum of parts: "igi 5 ĝal" is 1/5; a half and a third have signs. */
const cuneiformNumber = (whole: (count: number) => string): NumberWriter =>
  numberWithParts({
    whole,
    part(bottom) {
      if (bottom === 2) return HALF;
      return bottom === 3 ? THIRD : `𒅆${whole(bottom)}𒅅`;
    },
    nothing: NOTHING,
  });

/** The number as Sumerian scribes wrote it. */
export const sumerianNumber = cuneiformNumber(sumerianWhole);
/** The number as Babylonian and Assyrian scribes wrote it. */
export const akkadianNumber = cuneiformNumber(akkadianWhole);
