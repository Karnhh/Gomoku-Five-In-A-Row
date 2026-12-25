// Writes a text in runes, by the habits of the people who carved each row. locales/runes.md tells which.
// Two habits hold for all: a letter that is doubled is carved once, and words have a dot or two between
// the parts of a sentence instead of a comma or a full stop.
//
// The s of the younger rows is always the short ᛌ, never the angular one: that shape, single or double, was
// taken over as a badge in the 1930s and is banned in some countries.
import { runicDigits } from './numbers.ts';

/** From sounds to runes: the letters of the one stand above those of the other. */
const table = (sounds: string, runes: string) => {
  const to = runes.split(' ');
  return new Map(sounds.split(' ').map((sound, i) => [sound, to[i]]));
};

const ELDER = table(
  'f u þ a r k g w h n i j ï p z s t b e m l ŋ d o',
  'ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ ᚷ ᚹ ᚺ ᚾ ᛁ ᛃ ᛇ ᛈ ᛉ ᛊ ᛏ ᛒ ᛖ ᛗ ᛚ ᛜ ᛞ ᛟ',
);
const ENGLISH = table(
  'f u þ o r c g w h n i p x s t b e m l ŋ d a æ y ᴇ',
  'ᚠ ᚢ ᚦ ᚩ ᚱ ᚳ ᚷ ᚹ ᚻ ᚾ ᛁ ᛈ ᛉ ᛊ ᛏ ᛒ ᛖ ᛗ ᛚ ᛝ ᛞ ᚪ ᚫ ᚣ ᛠ',
);
const LONG = table('f u þ ą r k h n i a s t b m l ʀ', 'ᚠ ᚢ ᚦ ᚬ ᚱ ᚴ ᚼ ᚾ ᛁ ᛅ ᛌ ᛏ ᛒ ᛘ ᛚ ᛦ');
const SHORT = table('f u þ ą r k h n i a s t b m l ʀ', 'ᚠ ᚢ ᚦ ᚭ ᚱ ᚴ ᚽ ᚿ ᛁ ᛆ ᛌ ᛐ ᛓ ᛙ ᛚ ᛧ');
const MEDIEVAL = table(
  'f v u þ o ø r k g h n i a æ s t d b p m l y e',
  'ᚠ ᚡ ᚢ ᚦ ᚮ ᚯ ᚱ ᚴ ᚵ ᚼ ᚿ ᛁ ᛆ ᛅ ᛌ ᛐ ᛑ ᛒ ᛔ ᛘ ᛚ ᛦ ᛂ',
);
const DALARNA = table(
  'a b c d e f g h i k l m n o p r s t u y å ä ö',
  'ᛆ ᛒ ᛍ ᛑ ᛂ ᚠ ᚵ ᚼ ᛁ ᚴ ᛚ ᛘ ᚿ ᚮ ᛔ ᚱ ᛌ ᛐ ᚢ ᛦ ᛆ\u030a ᛆ\u0308 ᚮ\u0308',
);

type Sounds = readonly (readonly [RegExp, string])[];

/** The r of these words was always one; at the end of others it had been a z and kept a rune of its own. */
const OLD_R =
  /^(fyrir|eptir|undir|yfir|þar|hvar|hver|var|vár|hér|svar|svǫr|fjǫgur|(ný)?ár|ber|fór|far|ger|gǫr|sker|sumar|óskýr)$/;

/** Old Norse as the Viking Age heard it: sixteen runes for all its sounds. */
const VIKING: Sounds = [
  [/^ok$/, 'auk'], // so carved on most stones
  [/^(á|þá|fá|ást.*)$/, '$1̨'], // these had lost an n
  [/^(þ|f|)ą́$/, '$1ą'],
  [/^ást(.*)̨$/, 'ąst$1'],
  [/[aá](?=[nm])/g, 'ą'],
  [/(?<=[aeiouyáéíóúýæœøǫkgfpbmv])r$/, 'ʀ'],
  [/x/g, 'ks'],
  [/ei/g, 'ai'],
  [/ey|ǫ/g, 'au'],
  [/[áæ]/g, 'a'],
  [/[eéíj]/g, 'i'],
  [/[oóúvyýøœw]/g, 'u'],
  [/[gcq]/g, 'k'],
  [/d/g, 't'],
  [/p/g, 'b'],
  [/ð/g, 'þ'],
  [/z/g, 's'],
];
const MIDDLE_AGES: Sounds = [
  [/x/g, 'ks'],
  [/á/g, 'a'],
  [/é/g, 'e'],
  [/[íj]/g, 'i'],
  [/[óǫ]/g, 'o'],
  [/[úw]/g, 'u'],
  [/ý/g, 'y'],
  [/œ/g, 'ø'],
  [/[cq]/g, 'k'],
  [/ð/g, 'þ'],
  [/z/g, 's'],
];
const SWEDISH: Sounds = [
  [/x/g, 'ks'],
  [/é/g, 'e'],
  [/j/g, 'i'],
  [/[vw]/g, 'u'],
  [/q/g, 'k'],
  [/z/g, 's'],
];
const OLD_ENGLISH: Sounds = [
  [/[kq]/g, 'c'],
  [/ea/g, 'ᴇ'],
  [/ng/g, 'ŋ'],
  [/ð/g, 'þ'],
  [/v/g, 'f'],
  [/j/g, 'i'],
  [/z/g, 's'],
];
const GOTHIC: Sounds = [
  [/gg/g, 'ŋ'],
  [/g(?=[kq])/g, 'ŋ'],
  [/q/g, 'kw'],
  [/ƕ/g, 'hw'],
  [/x/g, 'ks'],
  [/ei/g, 'ï'],
  [/c/g, 'k'],
  [/[vy]/g, 'w'],
];

/** The rows of runes: how a word is brought to its sounds, and the rune of each. */
const ROWS = {
  elder: [GOTHIC, ELDER],
  english: [OLD_ENGLISH, ENGLISH],
  long: [VIKING, LONG],
  short: [VIKING, SHORT],
  medieval: [MIDDLE_AGES, MEDIEVAL],
  dalarna: [SWEDISH, DALARNA],
} as const;
export type Row = keyof typeof ROWS;

/** Every rune the texts of a row may have. */
export const runesOf = (row: Row) => [...ROWS[row][1].values()];

/** One word in runes. */
export function spell(word: string, row: Row): string {
  const [sounds, runes] = ROWS[row];
  const lower = word.toLowerCase().normalize('NFC');
  // an r that was always one is hidden from the rule for the others
  const start = sounds === VIKING && (OLD_R.test(lower) || lower.endsWith('rr')) ? lower + '|' : lower;
  const heard = sounds.reduce((s, [from, to]) => s.replace(from, to), start).replace('|', '');
  return [...heard.replace(/(.)\1+/gu, '$1')]
    .map((sound) => {
      const rune = runes.get(sound);
      if (!rune) throw new Error(`No rune for the ${sound} of ${word}`);
      return rune;
    })
    .join('');
}

/** Marks of a message, which stay: values, choices and bold words. */
const MARKS = /\{\w+, (?:plural|select),|(?:=\d+|other|one|yes|no) \{|\{\w+\}|<\/?b>|[{}#]/;
/** Formulas, coordinates, names of files, and characters to type (0 and 1 in a room code, ⌘⇧4), which stay too. */
const FORMULAS =
  /[\p{L}\d().^/]*[⁰¹²³⁴-⁹₀-₉ᵐₙ][\p{L}\d().^/⁰¹²³⁴-⁹₀-₉ᵐₙ]*(?<!\.)|O\([^)]*\)+|\d[\d.]* × (?=10[⁰¹²³⁴-⁹])|\b[bmk] [=≤] \d+|[A-Z]\d+|A–O|\[y, x\]|\b0, O, 1\b|⌘\S+|(?:[a-z]+-)+\d[\d.]*(?:-[a-z]+)*|\d\.\d-[a-z-]+|\/api[\w/]*/u;
const WORDS = /\p{L}+/u;
const NUMBERS = /\d+(?:[,\u00a0]\d{3})*(?:\.\d+)?/;
/** What ends a part of a sentence or all of it. */
const COMMAS = /(?<=\S)[,;](?=\s)/;
const STOPS = /(?<=\S)[.:?!](?=[\s“”)}<]|$)/;
const TOKENS = new RegExp([MARKS, FORMULAS, WORDS, NUMBERS, COMMAS, STOPS].map((r) => `(${r.source})`).join('|'), 'gu');

/**
 * A text of the site in runes. `kept` are the words that stay in Latin letters: names and code, the same
 * ones as in the Persian text.
 */
export function toRunes(text: string, row: Row, kept: ReadonlySet<string>): string {
  const numbers = row === 'dalarna' ? (n: string) => n : (n: string) => runicDigits(n.replaceAll(',', '\u00a0'));
  const written = text.replace(TOKENS, (all, mark, formula, word, number, comma, stop) => {
    if (mark || formula) return all;
    if (number) return numbers(number);
    if (comma) return '᛫';
    if (stop) return '᛬';
    return kept.has(word) ? word : spell(word === 's' ? 'sek' : word, row); // no single s, see above
  });
  // No line starts with a dot. One may end behind ᛬, even before a no-break space, but not before U+2060.
  return written.replace(/(?<![^᛬]) (?=·)/g, '\u2060\u00a0').replace(/ (?=·)/g, '\u00a0');
}
