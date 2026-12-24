// The numbers of the rune calendars: a line on the stave is one, a bow is five. The calendars went to 19.
// Edvard Larsson, whose notes of 1885 have the oldest runes known to put them in places as we do 0–9, is
// followed here: they count in tens. locales/runes.md has more about them.

const digit = (d: string) => String.fromCharCode(0xff10 + Number(d));

/** The digits of a text as those signs. They are full-width digits, which the site's font draws. */
export const runicDigits = (text: string) => text.replace(/\d/g, digit);

/** The number in those signs, with a fixed count of decimals if one is given. From 10,000 on in groups of three. */
export function runicNumber(n: number, decimals?: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return `−${runicNumber(-n, decimals)}`;
  const [whole, fraction] = (decimals === undefined ? String(n) : n.toFixed(decimals)).split('.');
  const groups = whole.length > 4 ? whole.replace(/\B(?=(\d{3})+$)/g, '\u00a0') : whole;
  return runicDigits(fraction ? `${groups}.${fraction}` : groups);
}
