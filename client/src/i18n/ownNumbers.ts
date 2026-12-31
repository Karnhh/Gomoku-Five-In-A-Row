// What the scripts with numbers of their own have in common.

/** Writes a number, with a fixed count of decimals if one is given. */
export type NumberWriter = (value: number, decimals?: number) => string;

/** Puts `minus` in front of negative numbers. `write` gets the others; what is no number at all stays as it is. */
export const signed =
  (minus: string, write: NumberWriter): NumberWriter =>
  (value, decimals) => {
    if (!Number.isFinite(value)) return String(value);
    return value < 0 ? minus + write(-value, decimals) : write(value, decimals);
  };

/** The digits of a number before and behind the point; none behind it for a whole number. */
export function digitsOf(value: number, decimals?: number): [whole: string, fraction: string] {
  const [whole, fraction = ''] = (decimals === undefined ? String(value) : value.toFixed(decimals)).split('.');
  return [whole, fraction];
}
