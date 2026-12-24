// Numbers in hieroglyphs. Egyptian has a sign for each power of ten and repeats it: 23 is two tens
// and three strokes. Unicode has the groups of two to nine as single characters, right after the sign.
const POWERS: [value: number, sign: number, hasGroups: boolean][] = [
  [100_000, 0x13190, false], // a tadpole
  [10_000, 0x130ad, true], // a finger
  [1_000, 0x131bc, true], // a lotus
  [100, 0x13362, true], // a coil of rope
  [10, 0x13386, true], // a hobble for cattle
  [1, 0x133fa, true], // a stroke
];
/** A kneeling god with raised arms. */
const MILLION = '\u{13068}';
/** "Good, complete": what accountants wrote when nothing was left over. */
const ZERO = '\u{13124}';
const HALF = '\u{1341B}';
/** A mouth above a number makes it a part: a mouth and three strokes are 1/3. */
const PART = '\u{1308B}';

function whole(n: number): string {
  if (n === 0) return ZERO;
  const millions = Math.floor(n / 1_000_000);
  const rest = n % 1_000_000;
  // Repeated up to nine times; beyond that a number behind the sign says how often.
  const big = millions > 9 ? `${MILLION}\u00a0${whole(millions)}${rest ? '\u00a0' : ''}` : MILLION.repeat(millions);
  return POWERS.reduce((out, [value, sign, hasGroups]) => {
    const count = Math.floor(rest / value) % 10;
    if (!count) return out;
    return out + (hasGroups ? String.fromCodePoint(sign + count - 1) : String.fromCodePoint(sign).repeat(count));
  }, big);
}

/** Two different parts, 1/a + 1/b, that make up top/bottom exactly, with the smallest b. */
function twoParts(top: number, bottom: number, from: number): number[] | undefined {
  let best: number[] | undefined;
  for (let a = Math.max(from, Math.ceil(bottom / top)); a <= (2 * bottom) / top; a++) {
    const b = (a * bottom) / (top * a - bottom); // 1 / (top/bottom - 1/a)
    if (Number.isInteger(b) && b > a && (!best || b < best[1])) best = [a, b];
  }
  return best;
}

/** Egyptian wrote a fraction as a sum of different parts: 0.7 is 1/2 + 1/5. As few as possible, up to three. */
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

/** The number in hieroglyphs. Fractions are rounded to hundredths, or to tenths if no three parts make them up. */
export function egyptianNumber(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return `−${egyptianNumber(-n, decimals)}`;
  const places = Math.min(decimals, 2);
  const hundredths = Math.round(Number(n.toFixed(places)) * 100);
  const top = hundredths % 100;
  if (!top) return whole(hundredths / 100);
  const fraction = parts(top, 100);
  if (!fraction) return egyptianNumber(n, 1);
  return (
    (hundredths > 100 ? whole(Math.floor(hundredths / 100)) : '') +
    fraction.map((part) => (part === 2 ? HALF : PART + whole(part))).join('')
  );
}
