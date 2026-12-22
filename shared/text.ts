// Line breaks a reader would never make: a number split from what it counts ("5 | ตัว",
// "15 × | 15", "Player | 1"). keepTogether() swaps the plain space in those spots for a
// no-break space (U+00A0), which looks the same but lets the browser break only elsewhere.
// Breaks inside Thai words are left to the browser's own Thai dictionary.

const NBSP = '\u00a0';
/** letters of the Thai block */
const TH = '\\u0E00-\\u0E7F';

/** Thai words that count or measure the number before them (Thai has no spaces, so whatever follows is fine) */
const TH_UNITS = 'ตัว|ตา|คน|วินาที|นาที|ชั้น|จุด|ครั้ง|เม็ด|แถว|ช่อง|แบบ|ข้อ|รอบ|เท่า|ตำแหน่ง|ทาง|ด่าน';
/** English units, as whole words */
const EN_UNITS =
  'ms|s|px|players?|moves?|minutes?|seconds?|stones?|ply|plies|points?|rows?|times|ways?|nodes?|gates?|steps?';

/** "15 × 15", "3 – 8", "۱۵ × ۱۵": the sign and both numbers, in any digits */
const RANGE = /(\p{Nd}) ([×x–-]) (?=\p{Nd})/gu;
/** a number and the unit after it: "5 ตัว", "5 minutes", "1.0 วินาที" (but not "15 ใคร") */
const UNIT_AFTER = new RegExp(`(\\d) (?=(?:${TH_UNITS})|(?:${EN_UNITS})(?![A-Za-z])|%)`, 'g');
/** a word and a short number after it: "Player 1", "ผู้เล่น 8", "Move 21" (not times or decimals) */
const LABEL_NUMBER = new RegExp(`([A-Za-z${TH}]) (?=\\d{1,3}(?![\\d.,:]))`, 'g');

/** the name of the goal, which reads as one idea: "five in a row", "5 in a row" */
const IN_A_ROW = /\b(five|5) in a row\b/gi;

/** Glue numbers to their neighbours (and the goal's name together) so a line never breaks inside them. */
export function keepTogether(text: string): string {
  if (/in a row/i.test(text)) text = text.replace(IN_A_ROW, (m) => m.replace(/ /g, NBSP));
  if (!/\p{Nd}/u.test(text)) return text;
  return text.replace(RANGE, `$1${NBSP}$2${NBSP}`).replace(UNIT_AFTER, `$1${NBSP}`).replace(LABEL_NUMBER, `$1${NBSP}`);
}

/** The same text with ordinary spaces again, for searching and comparing. */
export const plainSpaces = (text: string): string => text.replace(/\u00a0/g, ' ');
