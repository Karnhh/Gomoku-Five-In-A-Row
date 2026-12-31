// Georgian in the letters of the church: Nuskhuri, with the older Asomtavruli as its capitals. Both have the letters
// of today's alphabet in the same order.
import { capitalsOf } from '../capitals.ts';
import { inOrder, LetterTable } from '../letterTable.ts';

/** A letter of today's alphabet. */
const LETTER = '[ა-ჰ]';
const NUSKHURI = new LetterTable('Nuskhuri', inOrder('აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ', 0x2d00));

/** A Georgian text in these letters. The same text in English shows where a sentence starts. */
export function inChurchLetters(text: string, english = ''): string {
  const capital = capitalsOf(text.replaceAll('„', '“'), english, LETTER); // Georgian opens a quotation below the line
  return text.replace(new RegExp(`${LETTER}+`, 'gu'), (word, at: number) => capital(NUSKHURI.spell(word), at));
}
