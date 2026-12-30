// Kapampangan in Kulitan, the script of Pampanga, which calligraphers and a movement to revive it use. It has no place
// in Unicode: the texts have the letters of its sister Baybayin, and the font in kulitan-font/ shows them as Kulitan,
// each syllable as one sign. A consonant that closes a syllable stands below it. There is one letter for d and r, and
// the letters of i and u also stand for y and w.
import { pointedWith } from '../pointed.ts';
import { signFor } from '../letterTable.ts';
import { spelledWords } from '../spelledWords.ts';
import { heardIn } from '../bikol/sounds.ts';

const CONSONANTS = new Map(
  Object.entries({ k: 'ᜃ', g: 'ᜄ', ŋ: 'ᜅ', t: 'ᜆ', d: 'ᜇ', r: 'ᜇ', n: 'ᜈ', p: 'ᜉ', b: 'ᜊ', m: 'ᜋ', l: 'ᜎ', s: 'ᜐ' }),
);
const [A, I, U] = 'ᜀᜁᜂ';
/** The vowel of a syllable by itself, behind a consonant, and behind y or w, whose letter would be a vowel alone. */
const VOWELS: Record<string, readonly [alone: string, sign: string, behindGlide: string]> = {
  a: [A, '', A],
  i: [I, 'ᜒ', 'ᜒ'],
  u: [U, 'ᜓ', 'ᜓ'],
  e: [A + I, I, A + I],
  o: [A + U, U, A + U],
};
const GLIDES = new Map([
  ['y', I],
  ['w', U],
]);
/** Below the syllable. */
const CLOSING = '᜔';
/** Unseen, before a syllable that begins with a vowel: its letter would join the syllable before it. */
const APART = '\u200c';

const SYLLABLE = /([^aeiou])?([aeiou])([^aeiou](?![aeiou]))?|[^aeiou]/g;
const letterOf = (sound: string): string => GLIDES.get(sound) ?? signFor(sound, CONSONANTS);

function syllableOf([match, first, vowel, last]: RegExpMatchArray): string {
  if (!vowel) return letterOf(match) + CLOSING; // two consonants begin the word
  const [alone, sign, behindGlide] = VOWELS[vowel];
  const isGlide = first !== undefined && GLIDES.has(first);
  const begun = first ? letterOf(first) + (isGlide ? behindGlide : sign) : alone;
  return begun + (last ? letterOf(last) + CLOSING : '');
}

function inSigns(word: string): string {
  const heard = heardIn(word)
    .replace(/h/g, '')
    .replace(/(?<=[^aeiouyw])y(?=[aeiou])/g, 'iy') // "sya" is si-ya
    .replace(/(?<=[^aeiouyw])w(?=[aeiou])/g, 'uw');
  return [...heard.matchAll(SYLLABLE)]
    .map(syllableOf)
    .map((signs, i) => (i > 0 && 'ᜀᜁᜂ'.includes(signs[0]) ? APART : '') + signs)
    .join('');
}

const spelled = spelledWords('\\w+', (word) => inSigns(word.toLowerCase()), 'AI|schema');
const pointed = pointedWith({ ',': '᜵', ';': '᜵', '.': '᜶' });
const joined = (text: string): string => text.replace(/(?<=\p{Script=Tagalog})-(?=\p{Script=Tagalog})/gu, '');

/** "Not" at the start of a sentence, which looks like the letter of a column. */
const NOT = /(?<=^|[.!?:>{] |[“{>])E(?= \p{Ll})/gu;

export const inKulitan = (text: string): string => pointed(joined(spelled(text.replace(NOT, 'e'))));
