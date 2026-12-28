// Fractions as a sum of different parts, as Egypt and Mesopotamia wrote them: 0.7 is 1/2 + 1/5.

/** Two different parts, 1/a + 1/b, that make up top/bottom exactly, with the smallest b. */
function twoParts(top: number, bottom: number, from: number): number[] | undefined {
  let best: number[] | undefined;
  for (let a = Math.max(from, Math.ceil(bottom / top)); a <= (2 * bottom) / top; a++) {
    const b = (a * bottom) / (top * a - bottom); // 1 / (top/bottom - 1/a)
    if (Number.isInteger(b) && b > a && (!best || b < best[1])) best = [a, b];
  }
  return best;
}

/** As few parts as possible, up to three. */
export function parts(top: number, bottom: number): number[] | undefined {
  if (bottom % top === 0) return [bottom / top];
  let best = twoParts(top, bottom, 2);
  if (best) return best;
  for (let a = Math.ceil(bottom / top); a <= (3 * bottom) / top; a++) {
    const others = twoParts(top * a - bottom, bottom * a, a + 1);
    if (others && (!best || others[1] < best[2])) best = [a, ...others];
  }
  return best;
}

/** The signs of a script for whole numbers and for parts. */
interface Signs {
  whole: (n: number) => string;
  /** a half, a third, … */
  part: (n: number) => string;
  /** where there is nothing to count */
  nothing: string;
}

const PLACES = 2;
const HUNDRED = 100;

/** Writes numbers with their fractions rounded to hundredths, or to tenths if no three parts make them up. */
export function numberWithParts({ whole, part, nothing }: Signs): (n: number, decimals?: number) => string {
  return function write(n: number, decimals = PLACES): string {
    if (!Number.isFinite(n)) return String(n);
    if (n < 0) return `−${write(-n, decimals)}`;
    const hundredths = Math.round(Number(n.toFixed(Math.min(decimals, PLACES))) * HUNDRED);
    if (!hundredths) return nothing;
    const top = hundredths % HUNDRED;
    if (!top) return whole(hundredths / HUNDRED);
    const fraction = parts(top, HUNDRED);
    if (!fraction) return write(n, 1);
    return (hundredths > HUNDRED ? whole(Math.floor(hundredths / HUNDRED)) : '') + fraction.map(part).join('');
  };
}
