// Arabic in the letters of its sister languages, one letter for another: Hebrew (the Jews of the Arab lands),
// Syriac ("Garshuni", their Christians), Samaritan, and Kufic, the oldest Arabic letters, which had no dots.
// Marks for vowels are left out, as in the Arabic text.

import { inRows, signFor } from '../letterTable.ts';

const ARABIC = /[\u0621-\u0652]+/gu;

/** Letters that are only seats of a hamza, or shapes of another one. */
const plain = (word: string): string =>
  word
    .replace(/[\u064b-\u0652ء]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/[ئى]/g, 'ي');

/** Writes the Arabic words of a text letter by letter. `finish` changes a word as a whole. */
const speller =
  (letters: Map<string, string>, finish: (word: string) => string = (word) => word) =>
  (text: string): string =>
    text.replace(ARABIC, (word) => finish([...plain(word)].map((letter) => letters.get(letter) ?? letter).join('')));

/** Scripts without a comma of their own use the one of Latin letters today. */
const LATIN_MARKS: Record<string, string> = { '،': ',', '؛': ';', '؟': '?' };

/** A text with these marks. */
export const withLatinMarks = (text: string): string => text.replace(/[،؛؟]/g, (mark) => LATIN_MARKS[mark]);

/** The dot above a letter. */
const DOT = '\u05c4';
const HEBREW = inRows(
  'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه ة و ي',
  `א ב ת ת${DOT} ג ח כ${DOT} ד ד${DOT} ר ז ס ש צ צ${DOT} ט ט${DOT} ע ג${DOT} פ ק כ ל מ נ ה ה ו י`,
);
/** The shapes at the end of a word. */
const HEBREW_ENDS = inRows('כ מ נ פ צ', 'ך ם ן ף ץ');
/** Judeo-Arabic. A dot marks the Arabic letters Hebrew lacks, as the dot of the Arabic letter does. */
const hebrew = speller(HEBREW, (word) =>
  word.replace(/([כמנפצ])(\u05c4?)$/, (_, letter: string, dot: string) => signFor(letter, HEBREW_ENDS) + dot),
);

/** An Arabic text in Hebrew letters. */
export const inHebrew = (text: string): string => withLatinMarks(hebrew(text));

/** The dot under a letter that is spoken with more breath. */
const SOFT = '\u0742';
/** Garshuni: a dot for the sounds Syriac lacks, letters of its own for ج and ظ, and two dots on ة. */
export const inSyriac = speller(
  inRows(
    'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه ة و ي',
    `ܐ ܒ ܬ ܬ${SOFT} ܔ ܚ ܟ${SOFT} ܕ ܕ${SOFT} ܪ ܙ ܣ ܫ ܨ ܨ\u0307 ܛ ܜ ܥ ܓ${SOFT} ܦ ܩ ܟ ܠ ܡ ܢ ܗ ܗ\u0308 ܘ ܝ`,
  ),
);

/** Samaritan, whose 22 letters stand for the related sounds of Arabic too. */
const samaritan = speller(
  inRows(
    'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه ة و ي',
    'ࠀ ࠁ ࠕ ࠕ ࠂ ࠇ ࠊ ࠃ ࠃ ࠓ ࠆ ࠎ ࠔ ࠑ ࠑ ࠈ ࠈ ࠏ ࠂ ࠐ ࠒ ࠊ ࠋ ࠌ ࠍ ࠄ ࠄ ࠅ ࠉ',
  ),
);

/** An Arabic text in Samaritan letters. */
export const inSamaritan = (text: string): string => withLatinMarks(samaritan(text));

/** Kufic. Without dots several letters look alike, and a reader knows the word from the others around it. */
export const inKufic = speller(
  inRows('ب ت ث ج خ ذ ز ش ض ظ غ ف ق ن ة ي', 'ٮ ٮ ٮ ح ح د ر س ص ط ع ڡ ٯ ں ه ى'),
  (word) => word.replace(/[ںى](?=[\u0621-\u06d3])/g, 'ٮ'), // inside a word they are a tooth like ب
);
