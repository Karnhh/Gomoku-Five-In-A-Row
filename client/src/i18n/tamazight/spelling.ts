// Standard Moroccan Tamazight in its other two scripts. The texts are written in Tifinagh, which has one letter
// for each sound, so every word can be spelled in Latin and in Arabic letters by a table.
// locales/zgh-Tfng.md tells where the tables come from.
import { firstLetters, upper } from '../capitals.ts';
import { inRows } from '../letterTable.ts';
import { turned } from '../rightToLeft.ts';

const LATIN = inRows(
  'ⴰ ⴱ ⴳ ⴷ ⴹ ⴻ ⴼ ⴽ ⵀ ⵃ ⵄ ⵅ ⵇ ⵉ ⵊ ⵍ ⵎ ⵏ ⵓ ⵔ ⵕ ⵖ ⵙ ⵚ ⵛ ⵜ ⵟ ⵡ ⵢ ⵣ ⵥ ⵯ ⵒ ⵠ',
  'a b g d ḍ e f k h ḥ ɛ x q i j l m n u r ṛ ɣ s ṣ c t ṭ w y z ẓ ʷ p v',
);
/** Arabic has no letter for the short ⴻ, and does not show the rounded lips of ⵯ. */
const ARABIC = new Map([
  ...inRows(
    'ⴰ ⴱ ⴳ ⴷ ⴹ ⴼ ⴽ ⵀ ⵃ ⵄ ⵅ ⵇ ⵉ ⵊ ⵍ ⵎ ⵏ ⵓ ⵔ ⵕ ⵖ ⵙ ⵚ ⵛ ⵜ ⵟ ⵡ ⵢ ⵣ ⵥ ⵒ ⵠ',
    'ا ب ݣ د ض ف ك ه ح ع خ ق ي ج ل م ن و ر ر غ س ص ش ت ط و ي ز ڞ پ ڤ',
  ),
  ...['ⴻ', 'ⵯ'].map((letter) => [letter, ''] as const),
]);
/** A vowel at the start of a word stands on an alif with a hamza. */
const FIRST_VOWELS = inRows('ⴰ ⵉ ⵓ', 'أ إ أو');
/** What marks a doubled consonant. */
const SHADDA = '\u0651';

const TIFINAGH = /[\u2d30-\u2d7f]/g;
const letterOf = (letters: ReadonlyMap<string, string>, letter: string): string => {
  const written = letters.get(letter);
  if (written === undefined) throw new Error(`No letter for ${letter}`);
  return written;
};

/** Names in the texts, which have capitals in Latin letters. */
const NAMES = /\b(?:taylanda|lay su tay|ram kamhang|tik-tak-tu|dalarna)\b/g;

/**
 * In Latin letters. They have capitals: at the start of the text, of its sentences and of the words in quotation
 * marks, unless the English text begins there with a small letter.
 */
export function toLatin(text: string, english = ''): string {
  return text
    .replace(firstLetters(english, '[\u2d30-\u2d7f]'), (letter) => upper(letterOf(LATIN, letter)))
    .replace(TIFINAGH, (letter) => letterOf(LATIN, letter))
    .replace(NAMES, (name) => name.replace(/\b[a-z]/g, upper));
}

/** In Arabic letters, from right to left. */
export const toArabic = (text: string): string =>
  turned(text)
    .replace(/([\u2d30-\u2d6e])\1/g, `$1${SHADDA}`)
    .replace(/(?<![\p{L}\p{M}])[ⴰⵉⵓ]/gu, (vowel) => letterOf(FIRST_VOWELS, vowel))
    .replace(TIFINAGH, (letter) => letterOf(ARABIC, letter));
