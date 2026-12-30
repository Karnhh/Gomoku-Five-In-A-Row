// Numbers in hieroglyphs. Egyptian has a sign for each power of ten and repeats it: 23 is two tens
// and three strokes. Unicode has the groups of two to nine as single characters, right after the sign.
import { numberWithParts } from '../partFractions.ts';

/** The powers of ten below a million. */
const POWERS: readonly { value: number; sign: number; hasGroups: boolean }[] = [
  { value: 100_000, sign: 0x13190, hasGroups: false }, // a tadpole
  { value: 10_000, sign: 0x130ad, hasGroups: true }, // a finger
  { value: 1_000, sign: 0x131bc, hasGroups: true }, // a lotus
  { value: 100, sign: 0x13362, hasGroups: true }, // a coil of rope
  { value: 10, sign: 0x13386, hasGroups: true }, // a hobble for cattle
  { value: 1, sign: 0x133fa, hasGroups: true }, // a stroke
];
/** A kneeling god with raised arms. */
const MILLION = { value: 1_000_000, sign: '\u{13068}' };
/** "Good, complete": what accountants wrote when nothing was left over. */
const ZERO = '\u{13124}';
/** A half. */
const HALF = '\u{1341B}';
/** A mouth above a number makes it a part: a mouth and three strokes are 1/3. */
const PART = '\u{1308B}';
/** Parts a count from its unit; no line breaks there. */
const SPACE = '\u00a0';

/** No sign stands more often than this. */
const MOST_REPEATED = 9;

/** Repeated up to nine times; beyond that a number behind the sign says how often. */
function millions(count: number, isEnd: boolean): string {
  if (count <= MOST_REPEATED) return MILLION.sign.repeat(count);
  return MILLION.sign + SPACE + whole(count) + (isEnd ? '' : SPACE);
}

/** A whole number, the largest power first. */
function whole(total: number): string {
  if (total === 0) return ZERO;
  const rest = total % MILLION.value;
  const smaller = POWERS.map(({ value, sign, hasGroups }) => {
    const count = Math.floor(rest / value) % 10;
    if (!count) return '';
    return hasGroups ? String.fromCodePoint(sign + count - 1) : String.fromCodePoint(sign).repeat(count);
  });
  return millions(Math.floor(total / MILLION.value), rest === 0) + smaller.join('');
}

/** The number in hieroglyphs. */
export const egyptianNumber = numberWithParts({
  whole,
  part: (bottom) => (bottom === 2 ? HALF : PART + whole(bottom)),
  nothing: ZERO,
});
