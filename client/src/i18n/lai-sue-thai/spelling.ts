// Searching a page in Lai Sue Thai. Its readers type on today's Thai keyboard, in today's spelling
// or in the old one, so both are brought to the same form: เดียว and ดยว, วัน and วนน, ขอ and ข.
// locales/th-x-laisue.md has the rules and every word.

/** Words that differ by more than the rules below. */
const OLD_WORDS: [today: RegExp, old: string][] = [
  [/กระดาน/g, 'ขดาน'],
  [/กระดาษ/g, 'กดาษ'],
  [/กระทง/g, 'กทง'],
  [/ตะวัน/g, 'ตวนน'],
  [/อังกฤษ/g, 'องงกริด'],
  [/เล่น/g, 'เหล้น'],
  [/ถึง/g, 'เถืง'],
  [/หนึ่ง/g, 'ณื่ง'],
  [/ช่วย/g, 'ช่อย'],
  [/เงิน/g, 'เงือน'],
  [/และ/g, 'แล่'],
  [/ไทย/g, 'ไท'],
  [/ไม่/g, 'บ่'],
  [/จะ|จัก/g, 'จกก'],
  [/จึง/g, 'จึ่ง'],
  [/ระวัง/g, 'รวงง'],
  [/ระแวง/g, 'รแวง'],
  [/ระหว่าง/g, 'รหว่าง'],
];

/** The same for a word in today's spelling and in that of the inscription. */
export function searchKey(text: string): string {
  let key = text.replace(/\u200b|\u2060|\u0e3a/g, '').toLowerCase();
  for (const [today, old] of OLD_WORDS) key = key.replace(today, old);
  return key
    .replace(/.\u0e4c/g, '') // a silenced letter
    .replace(/[\u0e47-\u0e4b]/g, '') // tones, and the sign for a short vowel
    .replace(/ฃ/g, 'ข')
    .replace(/ฅ/g, 'ค')
    .replace(/[ศษ]/g, 'ส')
    .replace(/ณ/g, 'น')
    .replace(/ญ/g, 'ย')
    .replace(/ัว/g, 'วว')
    .replace(/ั([ก-ฮ])/g, '$1$1')
    .replace(/เ([ก-ฮ]{1,2})ีย([ก-ฮ])/g, '$1ย$2')
    .replace(/เ([ก-ฮ]{1,2})ีย/g, '$1ียย')
    .replace(/เ([ก-ฮ]{1,2})ิ([ก-ฮ])/g, 'เ$1ื$2')
    .replace(/([ก-ฮ]|ื)อ+/g, '$1');
}
