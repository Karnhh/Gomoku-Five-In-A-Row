// Digits and letters that Unicode has more than once, in the same order each time.

/** Turns the digits of another script, which `zero` begins, into 0–9. */
export function digitsFrom(zero: string): (text: string) => string {
  const first = zero.charCodeAt(0);
  const digits = new RegExp(`[${zero}-${String.fromCharCode(first + 9)}]`, 'g');
  return (text) => text.replace(digits, (digit) => String(digit.charCodeAt(0) - first));
}

/** How far the wide form of a sign stands behind the usual one. */
const WIDE = 0xfee0;

/**
 * Latin letters and digits in the form that is as wide as a Chinese character. The fonts of this site draw signs that
 * Unicode lacks in their places.
 */
export const fullWidth = (text: string): string =>
  text.replace(/[\da-zA-Z]/g, (sign) => String.fromCharCode(sign.charCodeAt(0) + WIDE));
