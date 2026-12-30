// Persian in the letters of the Manichaeans. The oldest poems in the Persian of today, of the 10th century, were found
// in them at Turfan. They write what the Arabic letters write: long vowels and the ends of words, not the short vowels.
import { inRows, signFor } from '../letterTable.ts';
import { pointedWith } from '../pointed.ts';

const LETTERS = inRows(
  'ا ب پ ت ث ج چ ح خ د ذ ر ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ه ی ء',
  '𐫀 𐫁 𐫛 𐫤 𐫘 𐫋 𐫝 𐫆 𐫍 𐫅 𐫉 𐫡 𐫉 𐫊 𐫘 𐫢 𐫘 𐫉 𐫎 𐫉 𐫙 𐫄 𐫜 𐫞 𐫐 𐫃 𐫓 𐫖 𐫗 𐫇 𐫆 𐫏 𐫏',
);
/** "And" has a sign of its own. */
const AND = '𐫈';
/** Letters with a hamza or another sign: a long a at the start of a word has two letters. */
const PLAIN = inRows('آ أ ؤ ئ', 'اا ا و ی');
const MARKS = /[\u064b-\u0655]/gu;

function inSigns(word: string): string {
  if (word === 'و') return AND;
  const letters = [...word].map((letter) => PLAIN.get(letter) ?? letter).join('');
  return [...letters].map((letter) => (letter === '\u200c' ? letter : signFor(letter, LETTERS))).join('');
}

/** A dot for a pause, and a dot in a dot at the end of a sentence. */
const pointed = pointedWith({ '،': '𐫴', '؛': '𐫴', '.': '𐫳' });
const ZERO = '۰'.charCodeAt(0);
const digits = (text: string): string =>
  text
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - ZERO))
    .replaceAll('٫', '.')
    .replaceAll('٬', ',');

/** The ezafe behind an h is a y, and the sign for an "-an" at the end of a word falls away with the other marks. */
export const inManichaean = (text: string): string =>
  pointed(
    digits(text)
      .replaceAll('هٔ', 'ه\u200cی')
      .replace(MARKS, '')
      .replace(/[\u0621-\u06d3](?:[\u0621-\u06d3\u200c]*[\u0621-\u06d3])?/gu, inSigns),
  );
