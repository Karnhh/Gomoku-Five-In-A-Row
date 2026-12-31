// Fractions as a sum of different parts, as Egypt and Mesopotamia wrote them: 0.7 is 1/2 + 1/5.
import { signed, type NumberWriter } from './ownNumbers.ts';

const MOST_PARTS = 3;

/**
 * Two different parts, 1/first + 1/second, that make up top/bottom exactly, with the smallest second one. The first is
 * not below `from`. Of two parts the larger one is at least half of the whole, which ends the search.
 */
function twoParts(top: number, bottom: number, from: number): number[] | undefined {
  let best: number[] | undefined;
  for (let first = Math.max(from, Math.ceil(bottom / top)); first <= (2 * bottom) / top; first++) {
    const second = (first * bottom) / (top * first - bottom); // 1 / (top/bottom - 1/first)
    if (Number.isInteger(second) && second > first && (!best || second < best[1])) best = [first, second];
  }
  return best;
}

/** As few parts as possible, up to three; of three the largest is at least a third of the whole. */
function parts(top: number, bottom: number): number[] | undefined {
  if (bottom % top === 0) return [bottom / top];
  let best = twoParts(top, bottom, 2);
  if (best) return best;
  for (let first = Math.ceil(bottom / top); first <= (MOST_PARTS * bottom) / top; first++) {
    const others = twoParts(top * first - bottom, bottom * first, first + 1);
    if (others && (!best || others[1] < best[2])) best = [first, ...others];
  }
  return best;
}

/** The signs of a script for whole numbers and for parts. */
interface Signs {
  whole: (count: number) => string;
  /** a half (2), a third (3), … */
  part: (bottom: number) => string;
  /** where there is nothing to count */
  nothing: string;
}

/** Decimals that count, and how many parts of the last one make up a whole. */
const PLACES = 2;
const HUNDRED = 100;

/** Writes numbers with their fractions rounded to hundredths, or to tenths if no three parts make them up. */
export function numberWithParts({ whole, part, nothing }: Signs): NumberWriter {
  const write = (value: number, decimals = PLACES): string => {
    const hundredths = Math.round(Number(value.toFixed(Math.min(decimals, PLACES))) * HUNDRED);
    if (!hundredths) return nothing;
    const top = hundredths % HUNDRED;
    if (!top) return whole(hundredths / HUNDRED);
    const fraction = parts(top, HUNDRED);
    if (!fraction) return write(value, 1);
    const before = hundredths > HUNDRED ? whole(Math.floor(hundredths / HUNDRED)) : '';
    return before + fraction.map(part).join('');
  };
  return signed('−', write);
}
