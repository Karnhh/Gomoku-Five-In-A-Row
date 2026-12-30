// Macedonian in Glagolitic, the first alphabet of the Slavs. The school of Ohrid copied its books in these letters from
// the 9th century on, and gave them up for Cyrillic in the 12th and 13th.
import { capitalized } from '../capitals.ts';
import { inRows, signFor } from '../letterTable.ts';

/** The letters of today with the ones that stood for the same sound, or for the older sound that became it. */
const LETTERS = inRows(
  'а б в г д ѓ е ж з ѕ и ј к л м н о п р с т ќ у ф х ц ч ш',
  'ⰰ ⰱ ⰲ ⰳ ⰴ ⰼ ⰵ ⰶ ⰸ ⰷ ⰹ ⰺ ⰽ ⰾ ⰿ ⱀ ⱁ ⱂ ⱃ ⱄ ⱅ ⱋ ⱆ ⱇ ⱈ ⱌ ⱍ ⱎ',
);
/** Two letters each: a soft consonant has the soft sign behind it. */
const PAIRS = inRows('љ њ џ', 'ⰾⱐ ⱀⱐ ⰴⰶ');
/** Marks that tell "ѝ" (to her) from "и" (and). */
const PLAIN = inRows('ѝ ѐ', 'и е');

/** One letter, small or capital. */
function letter(cyrillic: string): string {
  const small = cyrillic.toLowerCase();
  const written = PAIRS.get(small) ?? signFor(PLAIN.get(small) ?? small, LETTERS);
  return small === cyrillic ? written : capitalized(written);
}

/** A Macedonian text in Glagolitic. */
export const inGlagolitic = (text: string): string => text.normalize('NFC').replace(/[Ѐ-ӿ]/gu, letter);
