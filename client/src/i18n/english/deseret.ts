// English in the Deseret alphabet, made in Utah in the 1850s to write English as it is heard. Four books were printed
// in it. sounds.json has the sounds of each word, from the CMU Pronouncing Dictionary (its license is beside it), without
// the stress and with OH for the vowel of "not" and OW for that of "four", which the makers of the letters told apart
// from those of "far" and "for".
import { capitalized } from '../capitals.ts';
import { inRows, signFor } from '../letterTable.ts';
import { applied, type Rules } from '../rules.ts';
import { spelledWords } from '../spelledWords.ts';
import sounds from './sounds.json' with { type: 'json' };

const SOUNDS: Readonly<Record<string, string>> = sounds;
/** The letter of each sound. */
const LETTERS = inRows(
  'IY EY AA AO OW UW IH EH AE OH AH UH AY AW W Y HH P B T D CH JH K G F V TH DH S Z SH ZH R L M N NG',
  '𐐨 𐐩 𐐪 𐐫 𐐬 𐐭 𐐮 𐐯 𐐰 𐐱 𐐲 𐐳 𐐴 𐐵 𐐶 𐐷 𐐸 𐐹 𐐺 𐐻 𐐼 𐐽 𐐾 𐐿 𐑀 𐑁 𐑂 𐑃 𐑄 𐑅 𐑆 𐑇 𐑈 𐑉 𐑊 𐑋 𐑌 𐑍',
)
  .set('ER', '𐐲𐑉')
  .set('OY', '𐐱𐐮');

/** Words with two readings, where the other one is meant. The words put instead are in sounds.json. */
const HEARD: Rules = [
  [/(?<=\b(?:is|be|as|stone|points|pictures,) )read\b/gi, 'red'],
  [/\bRead(?=(?:<\/b>)?: )/g, 'Red'],
  [/\buse(?= of\b)/g, 'yoos'],
  [/\bUse(?= of\b)/g, 'Yoos'],
  [/(?<=iPhone |\ba )close\b/g, 'kloas'],
  [/(?<=<\/b> )estimate\b/g, 'estimait'],
  [/(?<=\bEach )record\b/g, 'rekord'],
  // the article, not the letter of a column or a move
  [/(?<=^|[.!?:>“{] |[“{>])A(?= (?:\p{Ll}|\d+-ply))/gu, 'Ah'],
  [/\bI(?= \p{Ll})/gu, 'Eye'],
];

/** The sounds of a word. The s of "site’s" is said as after any other word. */
function soundsOf(word: string): string {
  const plain = word.toLowerCase().replace(/[’ʼ]/g, "'");
  const owner = /^(.+)'s$/.exec(plain)?.[1];
  if (plain in SOUNDS) return SOUNDS[plain];
  if (owner === undefined || !(owner in SOUNDS)) throw new Error(`english/sounds.json lacks "${word}"`);
  const heard = SOUNDS[owner];
  if (/(?:[SZ]|[CSZ]H|JH)$/.test(heard)) return `${heard} IH Z`;
  return heard + (/(?:[PTKF]|TH)$/.test(heard) ? ' S' : ' Z');
}

/** One word, with its capital. */
function inLetters(word: string): string {
  const letters = soundsOf(word)
    .split(' ')
    .map((sound) => signFor(sound, LETTERS));
  return /^\P{Lu}/u.test(word) ? letters.join('') : capitalized(letters.join(''));
}

/** "s" stands for seconds, but not in "site’s". */
const UNITS = 'min|ms|px|(?<![’ʼ])s';
const spelled = spelledWords('\\w+(?:[’ʼ]\\w+)*', inLetters, 'AI', UNITS);

/** An English text in Deseret. */
export const inDeseret = (text: string): string => spelled(applied(HEARD, text));
