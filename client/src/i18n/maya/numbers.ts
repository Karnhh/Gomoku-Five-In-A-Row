// Maya numbers count in twenties: each place is worth twenty times the one after it, and a shell is zero.
// Unicode has the signs for 0–19.

const digit = (n: number) => String.fromCodePoint(0x1d2e0 + n);

/**
 * The number in Maya digits. What is less than one follows a point, in twentieths and in twentieths of
 * those, as many places as are needed, up to two: 0.45 is nine twentieths. Scribes had no fractions.
 */
export function mayaNumber(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return `−${mayaNumber(-n, decimals)}`;
  let parts = Math.round(Number(n.toFixed(Math.min(decimals, 2))) * 400);
  const places: number[] = [];
  do {
    places.unshift(parts % 20);
    parts = Math.floor(parts / 20);
  } while (parts || places.length < 3);
  const fraction = places.splice(-2);
  while (fraction.at(-1) === 0) fraction.pop();
  return places.map(digit).join('') + (fraction.length ? '.' + fraction.map(digit).join('') : '');
}
