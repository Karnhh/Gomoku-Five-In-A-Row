// Arabic in the letters its speakers carved into rock before Islam: Safaitic (the nomads of the Syrian desert),
// South Arabian (Qaryat al-Faw) and Nabataean (Namara, Hegra). They write consonants. Nabataean also writes a long
// i and u, and the vowel at the end of a word. A doubled consonant is written once.
import { eachWord, type Reading } from './reading.ts';
import { withLatinMarks } from './sisters.ts';

/** The consonants of a word with those of the short words before it. The sound t stands for ة, as they wrote it. */
function consonantsOf({ before, sound, feminine }: Reading): string {
  const start = before.join('').replace('lial', 'll').replace('al', "'l").replace(/[ai]/g, '');
  const word = /^[aiuAIU]/.test(sound) ? `'${sound}` : sound;
  return start + word.replace(/([^aiuAIU])\1/g, '$1') + (feminine && !sound.endsWith('t') ? 't' : '');
}

/** The sounds of reading.ts in the order of the rows below. */
const SOUNDS = "'btvjHxd*rzs$SDTZEgfqklmnhwy";
const lettersOf = (letters: string): Map<string, string> =>
  new Map([...letters].map((letter, i) => [SOUNDS[i], letter]));

const SAFAITIC = lettersOf('𐪑𐪈𐪉𐪛𐪔𐪂𐪍𐪕𐪙𐪇𐪘𐪊𐪆𐪎𐪓𐪗𐪜𐪒𐪖𐪐𐪄𐪋𐪁𐪃𐪌𐪀𐪅𐪚');
const SOUTH_ARABIAN = lettersOf('𐩱𐩨𐩩𐩻𐩴𐩢𐩭𐩵𐩹𐩧𐩸𐩪𐩦𐩮𐩳𐩷𐩼𐩲𐩶𐩰𐩤𐩫𐩡𐩣𐩬𐩠𐩥𐩺');
/** 22 letters for 28 sounds: د and ذ look alike, and so do ح and خ, ع and غ, ت and ث, ص and ض, ط and ظ, س and ش. */
const NABATAEAN = lettersOf('𐢁𐢃𐢞𐢞𐢄𐢊𐢊𐢅𐢅𐢛𐢉𐢝𐢝𐢙𐢙𐢋𐢋𐢗𐢗𐢘𐢚𐢏𐢑𐢓𐢕𐢇𐢈𐢍');
/** The shapes at the end of a word. */
const NABATAEAN_ENDS = new Map(
  Object.entries({ 𐢁: '𐢀', 𐢃: '𐢂', 𐢇: '𐢆', 𐢍: '𐢌', 𐢏: '𐢎', 𐢑: '𐢐', 𐢓: '𐢒', 𐢕: '𐢔', 𐢝: '𐢜' }),
);

/** Sounds in the letters of a script; those it does not write fall away. */
const carve = (letters: ReadonlyMap<string, string>, sounds: string): string =>
  [...sounds].map((sound) => letters.get(sound) ?? '').join('');

/** An Arabic text in Safaitic, without any vowel. */
export const inSafaitic = (text: string): string =>
  eachWord(withLatinMarks(text), (word) => carve(SAFAITIC, consonantsOf(word).replace(/[aiuAIU]/g, '')));

/** An Arabic text in South Arabian. A long i and u at the end are written, and an upright stroke parts the words. */
export const inSouthArabian = (text: string): string =>
  eachWord(withLatinMarks(text), (word) =>
    carve(
      SOUTH_ARABIAN,
      consonantsOf(word)
        .replace(/I$/, 'y')
        .replace(/U$/, 'w')
        .replace(/[aiuAIU]/g, ''),
    ),
  ).replace(/(?<=[\u{10a60}-\u{10a7c}]) (?=[\u{10a60}-\u{10a7c}])/gu, '𐩽 ');

/** An Arabic text in Nabataean. */
export const inNabataean = (text: string): string =>
  eachWord(withLatinMarks(text), (word) => {
    // a hamza inside a word was no longer heard: only the letter it sits on is left
    const seats = [...word.written.slice(1).matchAll(/[أؤئء]/g)].map(([seat]) => ({ ؤ: 'w', ئ: 'y' })[seat] ?? '');
    const [first, ...rest] = consonantsOf(word);
    const sounds =
      first +
      rest
        .join('')
        .replace(/'(?!l.*$)|'/g, (hamza, at: number) =>
          at < word.before.join('').length ? hamza : (seats.shift() ?? ''),
        );
    const vowels = sounds
      .replace(/A$/, /ى$/.test(word.written) ? 'y' : "'")
      .replace(/I/g, 'y')
      .replace(/U/g, 'w')
      .replace(/[aiuA]/g, '');
    const whole = carve(NABATAEAN, vowels + (word.an ? "'" : ''));
    return whole.replace(/.$/u, (letter) => NABATAEAN_ENDS.get(letter) ?? letter);
  });
