// Kyrgyz in the Old Turkic letters, which the Kyrgyz of the Yenisei carved on their stones in the 9th and 10th centuries.
// Most consonants have two letters, one beside the vowels of the back of the mouth and one beside those of the front. An
// a or e inside a word goes without saying: the letter before it tells which. The shapes are those of the Yenisei.
import { inRows, signFor } from '../letterTable.ts';
import { pointedWith } from '../pointed.ts';
import { turned } from '../rightToLeft.ts';
import { applied, type Rules } from '../rules.ts';
import { isBesideFront } from './harmony.ts';

/** Consonants beside the vowels of the back of the mouth, beside those of the front, and beside both. */
const BACK = inRows('б г д й к л н р с т', '𐰊 𐰎 𐰒 𐰗 𐰵 𐰟 𐰣 𐰻 𐰽 𐱄');
const FRONT = inRows('б г д й к л н р с т', '𐰌 𐰐 𐰓 𐰙 𐰛 𐰠 𐰥 𐰼 𐰾 𐱆');
const EVERYWHERE = inRows('м ң п з ч ш', '𐰢 𐰮 𐰯 𐰕 𐰳 𐱀');
const VOWELS = inRows('а е ы и о у ө ү', '𐰁 𐰅 𐰄 𐰄 𐰆 𐰆 𐰈 𐰈');
/** An e at the end of a word. */
const LAST_E = '𐰂';

/** Sounds that came later. The ж of today was a y: "жок" is "yok" on the stones. */
const OLDER: Rules = [
  [/[ъь]/g, ''],
  [/э/g, 'е'],
  [/щ/g, 'ш'],
  [/ц/g, 'с'],
  [/ж/g, 'й'],
  [/ф/g, 'п'],
  [/в/g, 'б'],
  [/х/g, 'к'],
  [/ю(?=.*[еөүи])|(?<=[еөүи].*)ю/g, 'йү'],
  [/ю/g, 'йу'],
  [/я/g, 'йа'],
  [/ё/g, 'йо'],
  [/(.)\1/gu, '$1'], // long vowels and doubled consonants are written once
];

/** One word. */
function inSigns(word: string): string {
  const letters = [...applied(OLDER, word.toLowerCase())];
  return letters
    .map((letter, at) => {
      if (BACK.has(letter)) return signFor(letter, isBesideFront(letters, at) ? FRONT : BACK);
      if (EVERYWHERE.has(letter)) return signFor(letter, EVERYWHERE);
      const [isFirst, isLast] = [at === 0, at === letters.length - 1];
      if (/[ае]/.test(letter) && !isFirst && !isLast) return '';
      return isLast && letter === 'е' ? LAST_E : signFor(letter, VOWELS);
    })
    .join('');
}

/** Two dots part the sentences, as they part the words on some stones. */
const pointed = pointedWith({ '.': '⁚' });

/** A Kyrgyz text in Old Turkic letters. */
export const inOldTurkic = (text: string): string => turned(pointed(text.replace(/[Ѐ-ӿ]+/gu, inSigns)));
