// Numbers as the diviners of the Shang wrote them: in tens, with a sign for every unit and a word for ten,
// a hundred, a thousand and ten thousand. Twenty, thirty and forty have signs of their own.
import { digitsOf, signed } from '../ownNumbers.ts';

const UNITS = '一二三四五六七八九';
/** 10, 20, … 90. */
const TENS = ['十', '廿', '卅', '卌', '五十', '六十', '七十', '八十', '九十'];

const TEN_THOUSAND = 10_000;
/** What tenths, hundredths and thousandths are parts of. */
const PARTS = ['十', '百', '千'];

/** A number below ten thousand. */
function small(count: number): string {
  const [thousands, hundreds, tens, units] = [1_000, 100, 10, 1].map((place) => Math.floor(count / place) % 10);
  return (
    (thousands ? `${UNITS[thousands - 1]}千` : '') +
    (hundreds ? `${UNITS[hundreds - 1]}百` : '') +
    (tens ? TENS[tens - 1] : '') +
    (units ? UNITS[units - 1] : '')
  );
}

/** A whole number. Every 萬 is ten thousand times what stands before it. */
function whole(count: number): string {
  if (count < TEN_THOUSAND) return small(count);
  return `${whole(Math.floor(count / TEN_THOUSAND))}萬${small(count % TEN_THOUSAND)}`;
}

/** "There is none." */
const NOTHING = '亡';

/**
 * The number in signs, with a fixed count of decimals if one is given. Nothing is 亡, "there is none", and
 * so is what a negative number lacks. The bones have no fractions: a half is 十分五, five parts of ten.
 */
export const oracleNumber = signed(NOTHING, (value, decimals) => {
  const [before, after] = digitsOf(value, decimals);
  const digits = after.replace(/0+$/, '').slice(0, PARTS.length);
  const part = digits && `${PARTS[digits.length - 1]}分${small(Number(digits))}`;
  if (!Number(before)) return part || NOTHING;
  return whole(Number(before)) + (part && `又${part}`);
});
