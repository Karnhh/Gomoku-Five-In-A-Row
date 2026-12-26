// Standard Moroccan Tamazight in its other two scripts. The texts are written in Tifinagh, which has one letter
// for each sound, so every word can be spelled in Latin and in Arabic letters by a table.
// locales/zgh-Tfng.md tells where the tables come from.
import { MARKS } from '../markup.ts';

/** From Tifinagh to another script: the letters of the one stand above those of the other. */
const table = (tifinagh: string, letters: string) => {
  const to = letters.split(' ');
  return new Map(tifinagh.split(' ').map((letter, i) => [letter, to[i]]));
};
const LATIN = table(
  'ⴰ ⴱ ⴳ ⴷ ⴹ ⴻ ⴼ ⴽ ⵀ ⵃ ⵄ ⵅ ⵇ ⵉ ⵊ ⵍ ⵎ ⵏ ⵓ ⵔ ⵕ ⵖ ⵙ ⵚ ⵛ ⵜ ⵟ ⵡ ⵢ ⵣ ⵥ ⵯ ⵒ ⵠ',
  'a b g d ḍ e f k h ḥ ɛ x q i j l m n u r ṛ ɣ s ṣ c t ṭ w y z ẓ ʷ p v',
);
/** Arabic has no letter for the short ⴻ, and does not show the rounded lips of ⵯ. */
const ARABIC = new Map([
  ...table(
    'ⴰ ⴱ ⴳ ⴷ ⴹ ⴼ ⴽ ⵀ ⵃ ⵄ ⵅ ⵇ ⵉ ⵊ ⵍ ⵎ ⵏ ⵓ ⵔ ⵕ ⵖ ⵙ ⵚ ⵛ ⵜ ⵟ ⵡ ⵢ ⵣ ⵥ ⵒ ⵠ',
    'ا ب ݣ د ض ف ك ه ح ع خ ق ي ج ل م ن و ر ر غ س ص ش ت ط و ي ز ڞ پ ڤ',
  ),
  ...['ⴻ', 'ⵯ'].map((letter) => [letter, ''] as const),
]);
/** A vowel at the start of a word stands on an alif with a hamza. */
const FIRST_VOWELS = table('ⴰ ⵉ ⵓ', 'أ إ أو');
/** What marks a doubled consonant. */
const SHADDA = '\u0651';

const TIFINAGH = /[\u2d30-\u2d7f]/g;
const letterOf = (letters: ReadonlyMap<string, string>, letter: string): string => {
  const written = letters.get(letter);
  if (written === undefined) throw new Error(`No letter for ${letter}`);
  return written;
};

const upper = (letter: string) => letter.toUpperCase();
/** Names in the texts, which have capitals in Latin letters. */
const NAMES = /\b(?:taylanda|lay su tay|ram kamhang|tik-tak-tu|dalarna)\b/g;

/**
 * In Latin letters. They have capitals: at the start of the text, of its sentences and of the words in quotation
 * marks, unless the English text begins there with a small letter.
 */
export function toLatin(text: string, english = ''): string {
  const starts = ['[.!?…]\\s', ': <b>'];
  if (/^\{\w+, plural, [^{]*\{\p{Lu}/u.test(english)) starts.push('^\\{\\w+, plural, .*(?:=\\d+|other) \\{');
  if (!/^\s*\p{Ll}/u.test(english)) starts.push('^\\s*(?:<b>)?');
  if (!/“\p{Ll}/u.test(english)) starts.push('“');
  const first = new RegExp(`(?<=${starts.join('|')})[\u2d30-\u2d7f]`, 'g');
  return text
    .replace(first, (letter) => upper(letterOf(LATIN, letter)))
    .replace(TIFINAGH, (letter) => letterOf(LATIN, letter))
    .replace(NAMES, (name) => name.replace(/\b[a-z]/g, upper));
}

/** A value, a number, a name or a formula such as O(b^(m/2)), without the full stop behind it. */
const LETTERS = '[\\w\\p{Script=Greek}⁰¹²³⁴-⁹₀-₉ᵐₙ]+';
const BRACKETS = '\\((?:[^()]|\\([^()]*\\))*\\)';
const TERM = `(?:\\{\\w+\\}|…|${LETTERS}(?:[.,\u00a0](?=\\d)${LETTERS})*(?:${BRACKETS})?)`;
/** Terms with signs between them, which would turn around among words that run from right to left. */
const CALCULATION = new RegExp(`${TERM}(?: [=×≤+] ${TERM})+|O${BRACKETS}`, 'gu');
const POINTED = { ',': '،', ';': '؛', '?': '؟', '→': '←', '←': '→' } as const;
/** A comma of a sentence, not of a message's mark or of a number. */
const PUNCTUATION = new RegExp(`(${MARKS.source}|\\[y, x\\]|0, O, 1)|,(?=\\s|$)|[;?→←]`, 'gu');

/** In Arabic letters, from right to left. */
export const toArabic = (text: string): string =>
  text
    .replace(CALCULATION, '\u2066$&\u2069')
    .replace(PUNCTUATION, (sign, kept?: string) => kept ?? POINTED[sign as keyof typeof POINTED])
    .replace(/([\u2d30-\u2d6e])\1/g, `$1${SHADDA}`)
    .replace(/(?<![\p{L}\p{M}])[ⴰⵉⵓ]/gu, (vowel) => letterOf(FIRST_VOWELS, vowel))
    .replace(TIFINAGH, (letter) => letterOf(ARABIC, letter));
