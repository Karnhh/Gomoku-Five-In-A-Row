// The numbers of the rune calendars: a line on the stave is one, a bow is five. The calendars went to 19.
// Edvard Larsson, whose notes of 1885 have the oldest runes known to put them in places as we do 0–9, is
// followed here: they count in tens. locales/runes.md has more about them.
import { digitsOf, signed } from '../ownNumbers.ts';
import { fullWidth } from '../signs.ts';

/** The digits of a text as those signs. They are full-width digits, which the site's font draws. */
export const runicDigits = (text: string): string => text.replace(/\d/g, (digit) => fullWidth(digit));

/** Numbers of up to four digits are not divided. */
const UNDIVIDED = 4;

/** The number in those signs, with a fixed count of decimals if one is given. From 10,000 on in groups of three. */
export const runicNumber = signed('−', (value, decimals) => {
  const [whole, fraction] = digitsOf(value, decimals);
  const groups = whole.length > UNDIVIDED ? whole.replace(/\B(?=(\d{3})+$)/g, '\u00a0') : whole;
  return runicDigits(fraction ? `${groups}.${fraction}` : groups);
});
