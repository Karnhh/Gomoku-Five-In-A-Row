// Numbers as the diviners of the Shang wrote them: in tens, with a sign for every unit and a word for ten,
// a hundred, a thousand and ten thousand. Twenty, thirty and forty have signs of their own.

const UNITS = '一二三四五六七八九';
const TENS = ['十', '廿', '卅', '卌', '五十', '六十', '七十', '八十', '九十'];

/** A number below ten thousand. */
function small(n: number): string {
  const [thousands, hundreds, tens, units] = [1000, 100, 10, 1].map((place) => Math.floor(n / place) % 10);
  return (
    (thousands ? UNITS[thousands - 1] + '千' : '') +
    (hundreds ? UNITS[hundreds - 1] + '百' : '') +
    (tens ? TENS[tens - 1] : '') +
    (units ? UNITS[units - 1] : '')
  );
}

/** A whole number. Every 萬 is ten thousand times what stands before it. */
function whole(n: number): string {
  if (n < 10_000) return small(n);
  return whole(Math.floor(n / 10_000)) + '萬' + small(n % 10_000);
}

/**
 * The number in signs, with a fixed count of decimals if one is given. Nothing is 亡, "there is none", and
 * so is what a negative number lacks. The bones have no fractions: a half is 十分五, five parts of ten.
 */
export function oracleNumber(n: number, decimals?: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return `亡${oracleNumber(-n, decimals)}`;
  const [before, after = ''] = (decimals === undefined ? String(n) : n.toFixed(decimals)).split('.');
  const digits = after.replace(/0+$/, '');
  const part = digits && ['十', '百', '千'][Math.min(digits.length, 3) - 1] + '分' + small(Number(digits.slice(0, 3)));
  if (!Number(before)) return part || '亡';
  return whole(Number(before)) + (part && '又' + part);
}
