// Kyrgyz in the Arabic letters of the Kyrgyz in China. Every vowel is written; k and g have one letter beside the
// vowels of the front of the mouth and another one beside those of the back.
import { inRows, signFor } from '../letterTable.ts';
import { turned } from '../rightToLeft.ts';

const LETTERS = inRows(
  'а б в д е ж з и й л м н ң о ө п р с т у ү ф х ч ш ы э ё ю я ц щ ъ ь',
  'ا ب ۋ د ە ج ز ى ي ل م ن ڭ و ۅ پ ر س ت ۇ ۉ ف ح چ ش ى ە يو يۇ يا تس ش - -',
)
  .set('ъ', '')
  .set('ь', '');
const FRONT = inRows('к г', 'ك گ');
const BACK = inRows('к г', 'ق ع');
const isFront = (vowel: string): boolean => /[эеөүи]/u.test(vowel);
/** и looks like ы; a hamza tells them apart in a word where no other letter does. */
const NEEDS_HAMZA = /^[^эеөүкг]*$/u;

function inSigns(word: string): string {
  const letters = [...word.toLowerCase()];
  const besideFront = (at: number): boolean => {
    const near = letters.slice(at + 1).find(isVowel) ?? letters.slice(0, at).reverse().find(isVowel);
    return near !== undefined && isFront(near);
  };
  const written = letters.map((letter, at) =>
    BACK.has(letter) ? signFor(letter, besideFront(at) ? FRONT : BACK) : signFor(letter, LETTERS),
  );
  const first = letters.indexOf('и');
  if (first >= 0 && NEEDS_HAMZA.test(letters.join(''))) written[first] = 'ئ';
  return written.join('');
}

function isVowel(letter: string): boolean {
  return /[аеёиоөуүыэюя]/u.test(letter);
}

export const inArabic = (text: string): string => turned(text.replace(/[Ѐ-ӿ]+/gu, inSigns));
