// Bikol in Basahan, the syllables in which the region wrote before Latin letters and here and there until the 19th
// century. A letter is a syllable with an a; a dot above makes it i or e, a dot below u or o, and a cross takes the vowel
// away. Unlike its Tagalog sister it has a letter for r. Unicode has one place for all of them.
import { spelledWords } from '../spelledWords.ts';
import { withMarks } from './marks.ts';
import { heardIn } from './sounds.ts';

// prettier-ignore
const LETTERS: Record<string, string> = {
  k: 'ᜃ', g: 'ᜄ', ŋ: 'ᜅ', t: 'ᜆ', d: 'ᜇ', n: 'ᜈ', p: 'ᜉ', b: 'ᜊ', m: 'ᜋ', y: 'ᜌ', r: 'ᜍ', l: 'ᜎ', w: 'ᜏ',
  s: 'ᜐ', h: 'ᜑ',
};
/** A vowel by itself, and behind a consonant. */
// prettier-ignore
const VOWELS: Record<string, readonly [alone: string, sign: string]> = {
  a: ['ᜀ', ''], i: ['ᜁ', 'ᜒ'], e: ['ᜁ', 'ᜒ'], u: ['ᜂ', 'ᜓ'], o: ['ᜂ', 'ᜓ'],
};
/** The cross that takes the vowel away. */
const WITHOUT_VOWEL = '᜔';

/** A word in small letters, letter by letter. */
function syllablesOf(word: string): string {
  const sounds = [...heardIn(word)];
  return sounds
    .map((sound, i) => {
      const before = sounds[i - 1];
      if (sound in VOWELS) return VOWELS[sound][before in LETTERS ? 1 : 0];
      if (!(sound in LETTERS)) throw new Error(`No Basahan letter for ${sound} in "${word}"`);
      return LETTERS[sound] + (sounds[i + 1] in VOWELS ? '' : WITHOUT_VOWEL);
    })
    .join('');
}

const spelled = spelledWords('\\w+', (word) => syllablesOf(word.toLowerCase()), 'AI|schema');

/** "I-click" begins with a syllable of its own, not with the letter that names a column of the board. */
const begun = (text: string): string => text.replace(/\bI-(?=\p{L})/gu, 'i-');

/** A Bikol text in Basahan. */
export const inBasahan = (text: string): string => withMarks(spelled(begun(text)));
