// Thai in the braille that Genevieve Caulfield made for the first school for the blind in Bangkok in 1939. It goes from
// left to right in one line, so a vowel around a consonant becomes one letter behind it.
import { applied, type Rules } from '../rules.ts';
import { brailled, inCells } from './cells.ts';
import { cells, inThaiDigits } from './numbers.ts';

const CONSONANTS = inCells(
  'ก 1245, ข 13, ฃ 356-13, ค 136, ฅ 36-136, ฆ 6-136, ง 12456, จ 245, ฉ 34, ช 346, ซ 2346, ฌ 6-346, ญ 6-13456, ฎ 6-145, ฏ 6-1256, ฐ 6-2345, ฑ 6-23456, ฒ 36-23456, ณ 6-1345, ด 145, ต 1256, ถ 2345, ท 23456, ธ 356-23456, น 1345, บ 1236, ป 12346, ผ 1234, ฝ 1346, พ 1456, ฟ 1246, ภ 6-1456, ม 134, ย 13456, ร 1235, ล 123, ว 2456, ศ 6-234, ษ 36-234, ส 234, ห 125, ฬ 6-123, อ 135, ฮ 123456, ฤ 1235-2, ฦ 123-2',
);
const VOWELS = inCells(
  'ะ 1, ั 345, า 16, ำ 1356, ิ 12, ี 23, ึ 246, ื 26, ุ 14, ู 25, เ 124, แ 126, โ 24, ไ 156, ใ 156-2, ๅ 16',
);
const SIGNS = inCells('่ 35, ้ 256, ๊ 2356, ๋ 236, ์ 356, ๆ 2, ็ 3, ฯ 56-23');
/** A mark at the end of a clause has a cell of its own before it. */
const MARKS = inCells(
  '. 456-256, ? 456-236, ! 456-235, ; 456-23, : 456-25, / 456-34, - 36, – 36, “ 236, ” 356, ( 2356, ) 2356',
).set(',', cells('3'));
const LETTERS = new Map([...CONSONANTS, ...VOWELS, ...SIGNS]);

/** What can stand between the two parts of a vowel: one consonant, or two that are said together. */
const FIRST = '((?:[กขคตปผพ][รลว]|[ทสซจด]ร|[ฟบ][รล]|ห[งญนมยรลว]|อย|ฉพ|สม|สน|ถล|ขย|[ก-ฮ]))';
/** The mark of the tone, if there is one. */
const TONE = '([่-๋]?)';
/** A vowel written before its consonant, between it and the tone, and behind it. */
const around = (before: string, between: string, after: string): RegExp =>
  new RegExp(`${before}${FIRST}${between}${TONE}${after}`, 'gu');
/** The consonant, these cells, and the tone. */
const as = (dots: string): string => `$1${cells(dots)}$2`;
/** Vowels of several signs, the longest first. */
const GATHERED: Rules = [
  [/ฯลฯ/g, cells('56-123')],
  [around('เ', '', 'าะ'), as('135-1')],
  [around('เ', 'ี', 'ยะ'), as('12356-1')],
  [around('เ', 'ื', 'อะ'), as('12345-1')],
  [around('เ', '', 'อะ'), as('146-1')],
  [around('เ', '', 'ะ'), as('124-1')],
  [around('แ', '', 'ะ'), as('126-1')],
  [around('โ', '', 'ะ'), as('24-1')],
  [around('เ', 'ี', 'ย'), as('12356')],
  [around('เ', 'ื', 'อ'), as('12345')],
  [around('เ', '', 'า'), as('235')],
  [around('เ', 'ิ', '(?=[ก-ฮ])'), as('456')],
  [around('เ', '', 'อ(?![ก-ฮ])'), as('146')], // with a consonant behind it, it is written sign by sign: เทอม
  [/ั([่-๋]?)วะ/g, `${cells('15-1')}$1`],
  [/ั([่-๋]?)ว/g, `${cells('15')}$1`],
  [/([่-๋])([ะำ])/g, '$2$1'],
];

const words = new Intl.Segmenter('th', { granularity: 'word' });
/** A word sign by sign, its vowels gathered. */
const word = (thai: string): string => [...applied(GATHERED, thai)].map((sign) => LETTERS.get(sign) ?? sign).join('');

/** Thai has no spaces between words, and no browser knows where a word of cells ends: an unseen space shows it. */
const inWords = (text: string): string =>
  text.replace(/[ก-๎]+/gu, (phrase) => [...words.segment(phrase)].map(({ segment }) => word(segment)).join('\u200b'));

/** The marks of a sentence. */
const marked = (text: string): string => text.replace(/[.?!;:/–“”(),-]/g, (mark) => MARKS.get(mark) ?? mark);

/** A Thai text in braille. English words in it keep their letters. */
export const inThaiBraille = brailled((text) =>
  inWords(
    inThaiDigits(text)
      .split(/([A-Za-z][\w-]*)/)
      .map((part, i) => (i % 2 ? part : marked(part)))
      .join(''),
  ),
);
