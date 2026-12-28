// Maya numbers count in twenties: each place is worth twenty times the one after it, and a shell is zero.
// Unicode has the signs for 0–19.
import { lastOf } from '@gomoku/shared/lists';

const ZERO = 0x1d2e0;
const BASE = 20;
/** Places behind the point. */
const FRACTION_PLACES = 2;
const digit = (n: number) => String.fromCodePoint(ZERO + n);

/**
 * The number in Maya digits. What is less than one follows a point, in twentieths and in twentieths of
 * those, as many places as are needed, up to two: 0.45 is nine twentieths. Scribes had no fractions.
 */
export function mayaNumber(n: number, decimals = FRACTION_PLACES): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return `−${mayaNumber(-n, decimals)}`;
  let parts = Math.round(Number(n.toFixed(Math.min(decimals, FRACTION_PLACES))) * BASE ** FRACTION_PLACES);
  const places: number[] = [];
  do {
    places.unshift(parts % BASE);
    parts = Math.floor(parts / BASE);
  } while (parts || places.length <= FRACTION_PLACES);
  const fraction = places.splice(-FRACTION_PLACES);
  while (lastOf(fraction) === 0) fraction.pop();
  return places.map(digit).join('') + (fraction.length ? '.' + fraction.map(digit).join('') : '');
}
