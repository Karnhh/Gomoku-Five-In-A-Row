// Chinese in Zhuyin, the signs with which children in Taiwan learn to read and with which most people there type. A
// syllable has one to three signs and the mark of its tone; the first tone has none, and the light one a dot in front.
// zhuyin.json has the reading of every character, as it is taught in Taiwan, and of words that read one in another way.
import readings from './zhuyin.json' with { type: 'json' };

/** The reading of every character. */
const CHARACTERS = new Map(
  Object.entries(readings.characters).flatMap(([sound, characters]) =>
    [...characters].map((character): [string, string] => [character, sound]),
  ),
);
/** Words that read a character in another way. */
const WORDS = new Map(Object.entries(readings.words));
const LONGEST_FIRST = [...WORDS.keys()].sort((a, b) => b.length - a.length);
const WORD = new RegExp(`${LONGEST_FIRST.join('|')}|\\p{Script=Han}`, 'gu');

/** The reading of a word or a character, with a space on either side. */
function reading(word: string): string {
  const read = WORDS.get(word) ?? CHARACTERS.get(word);
  if (!read) throw new Error(`chinese/zhuyin.json lacks "${word}"`);
  return ` ${read} `;
}

/** Marks that need no space around them, for they are as wide as a character. */
const WIDE = '，。、；：？！（）「」『』《》…～';

/** Syllables have a space between them, and one between them and a number, a letter or a value. */
const spaced = (text: string): string =>
  text
    .replace(WORD, reading)
    .replace(/ {2,}/g, ' ')
    .replace(new RegExp(` ?([${WIDE}]) ?`, 'g'), '$1')
    .replace(/(<\w+>|[{([“]) /g, '$1')
    .replace(/ (<\/\w+>|[})\]”])/g, '$1')
    .trim();

/** A Chinese text in Zhuyin. One beside another text has a space there, as the English one shows; Chinese characters need none. */
export const inZhuyin = (text: string, english = ''): string =>
  (text.startsWith(' ') ? ' ' : '') + spaced(text) + (/\S $/.test(english) ? ' ' : '');
