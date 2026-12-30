// Azerbaijani in Georgian letters, as in poems of Sayat-Nova, who sang at the court of Tiflis in the 18th century. The
// manuscripts have no letters for the vowels that Georgian lacks: "düşər" is დუშერ there.
import { LetterTable } from '../letterTable.ts';
import { small, spelledFromLatin } from './letters.ts';

// prettier-ignore
const LETTERS = new LetterTable(
  'Georgian',
  Object.entries({
    a: 'ა', b: 'ბ', c: 'ჯ', ç: 'ჩ', d: 'დ', e: 'ე', f: 'ფ', g: 'გ', ğ: 'ღ', h: 'ჰ', x: 'ხ', i: 'ი', j: 'ჟ',
    k: 'ქ', q: 'ყ', l: 'ლ', m: 'მ', n: 'ნ', o: 'ო', p: 'ფ', r: 'რ', s: 'ს', ş: 'შ', t: 'თ', u: 'უ', v: 'ვ',
    y: 'ჲ', z: 'ზ',
  }),
  { ə: 'e', ı: 'i', ö: 'o', ü: 'u' },
);

/** An Azerbaijani text in Georgian letters. */
export const inGeorgian = spelledFromLatin((word) => LETTERS.spell(small(word)));
