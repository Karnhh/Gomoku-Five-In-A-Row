// Azerbaijani in Armenian letters, as the poets of the Caucasus and of New Julfa wrote their songs in the 18th and 19th
// centuries. The letters are those of the songbook of Arti Oghlu, as Soner Atalan lists them (Motif Akademi 17/48, 2024).
import { LetterTable } from '../letterTable.ts';
import { replaceTokens } from '../markup.ts';
import { pointedWith } from '../pointed.ts';
import { isVowel, small, spelledFromLatin, withCapital } from './letters.ts';

// prettier-ignore
const CONSONANTS = {
  b: 'բ', c: 'ջ', ç: 'չ', d: 'դ', f: 'ֆ', g: 'կ', ğ: 'ղ', h: 'հ', x: 'խ', j: 'ժ', k: 'ք', q: 'գ', l: 'լ', m: 'մ',
  n: 'ն', p: 'փ', r: 'ր', s: 'ս', ş: 'շ', t: 'թ', v: 'վ', y: 'յ', z: 'զ',
};
const VOWELS = { a: 'ա', e: 'է', ı: 'ը', i: 'ի', o: 'օ', u: 'ու' };
const LETTERS = new LetterTable('Armenian', Object.entries({ ...CONSONANTS, ...VOWELS }));
/** Vowels that Armenian does not have are written with two letters behind a consonant, and with one elsewhere. */
// prettier-ignore
const FRONT: Record<string, readonly [behind: string, elsewhere: string]> = {
  ə: ['եա', 'ա'], ö: ['եօ', 'օ'], ü: ['իւ', 'ու'],
};

const spelled = spelledFromLatin((latin) => {
  const letters = [...small(latin)];
  const written = letters.map((letter, i) => {
    if (letter === 'r' && i === 0) return 'ռ';
    if (letter in FRONT) return FRONT[letter][i > 0 && !isVowel(letters[i - 1]) ? 0 : 1];
    return LETTERS.spell(letter);
  });
  return withCapital(latin, written.join(''));
});

/** A question and a call have their sign on the last vowel. */
const CALL =
  /(?<vowel>ու|իւ|եա|եօ|[աէըիօ])(?<rest>[^աէըիօեւ\P{Script=Armenian}]*)(?<sign>[?!])(?=(?<more> [\p{Lu}{])?)/gu;
const called = (text: string): string =>
  replaceTokens(
    text,
    CALL,
    ({ vowel, rest, sign, more }) => `${vowel}${sign === '?' ? '՞' : '՜'}${rest}${more ? '։' : ''}`,
  );
/** "։" ends a sentence, "՝" stands behind a label. */
const pointed = pointedWith({ '.': '։', ':': '՝', ';': '․' });

/** An Azerbaijani text in Armenian letters. */
export const inArmenian = (text: string): string => pointed(called(spelled(text)));
