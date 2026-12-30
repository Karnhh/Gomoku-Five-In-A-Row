// Balochi in the Latin letters of Balòtin, in which books and studies are printed beside those in Arabic ones: a grave
// accent marks the long a, e and o, c is the sound of "church". Arabic letters leave short vowels out, so every word is
// in latin.json.
import { capitalsOf } from '../capitals.ts';
import words from './latin.json' with { type: 'json' };

const WORDS: Readonly<Record<string, string>> = words;
const LETTERS = '[\\u0621-\\u06d3\\u06d5]';
/** Small words that are written behind the one before them: "bòrďa", "bòrďe". */
const ENDINGS: Record<string, string> = { ءَ: 'a', ءِ: 'e', اِت: 'et' };
/** Behind a verb these belong to it, elsewhere they are words: "kanant", "siàh ant". */
const VERB_ENDINGS: Record<string, string> = { ایں: 'èn', انت: 'ant' };
const VERBS = new Set('کن بکن دار گند گر کپ گوش لوٹ چار اوشت جنز بُرّ جن وان زان بدئے چکاس من سر'.split(' '));
/** Words that Arabic letters write with marks. */
const SMALL: Record<string, string> = { ءُ: 'o', اِنت: 'ent' };
// prettier-ignore
const MARKS: Record<string, string> = {
  '۔': '.', '،': ',', '؛': ';', '؟': '?', '←': '→', '→': '←',
  // unseen marks that keep formulas from turning around
  '\u2066': '', '\u2069': '',
};

/** A word, and the space in front of it. */
const TOKEN = new RegExp(`( ?)(${LETTERS}+)`, 'gu');

/** A Balochi text in Latin letters, with capitals where the English one has them. */
export function inLatin(text: string, english = ''): string {
  const capital = capitalsOf(text.replaceAll('۔', '.').replaceAll('؟', '?'), english, LETTERS);
  let before = '';
  return text
    .replace(TOKEN, (_, space: string, word: string, at: number) => {
      const isBehindWord = space !== '' && new RegExp(LETTERS, 'u').test(text[at - 1] ?? '');
      const joined = ENDINGS[word] ?? (VERBS.has(before) ? VERB_ENDINGS[word] : undefined);
      before = word;
      if (joined) return isBehindWord ? joined : `-${joined}`;
      const latin = SMALL[word] ?? VERB_ENDINGS[word] ?? WORDS[word];
      if (latin === undefined) throw new Error(`balochi/latin.json has no "${word}"`);
      return space + capital(latin, at + space.length);
    })
    .replace(/[۔،؛؟←→\u2066\u2069]/gu, (mark) => MARKS[mark])
    .replace(/([Mm])ani maiks/g, '$1inimax'); // "mini" is written like "my"
}
