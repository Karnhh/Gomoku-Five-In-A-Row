// Sundanese in its own script, in the standard of 1996 that schools and street signs of West Java use. A letter is a
// syllable with an a; signs around it change the vowel, add y, r or l behind the consonant, or close the syllable.
import { inRows, signFor } from '../letterTable.ts';
import { applied, type Rules } from '../rules.ts';
import { spelledWords } from '../spelledWords.ts';

const LETTERS = inRows(
  'k q g ŋ c j z ñ t d n p f v b m y r l w s x h',
  'ᮊ ᮋ ᮌ ᮍ ᮎ ᮏ ᮐ ᮑ ᮒ ᮓ ᮔ ᮕ ᮖ ᮗ ᮘ ᮙ ᮚ ᮛ ᮜ ᮝ ᮞ ᮟ ᮠ',
);
const ALONE = inRows('a i u é o e ö', 'ᮃ ᮄ ᮅ ᮆ ᮇ ᮈ ᮉ');
const VOWELS = inRows('i u é o e ö', 'ᮤ ᮥ ᮦ ᮧ ᮨ ᮩ').set('a', '');
/** Below or beside the consonant before them. */
const BEHIND = inRows('y r l', 'ᮡ ᮢ ᮣ');
const CLOSING = inRows('ŋ r h', 'ᮀ ᮁ ᮂ');
const SILENT = '᮪';

/** How words from other languages are said. */
const SAID: Record<string, string> = {};
/** One letter for each sound. */
const SOUNDS: Rules = [
  [/[áâ]/g, 'a'],
  [/ê/g, 'é'],
  [/eu/g, 'ö'],
  [/ng/g, 'ŋ'],
  [/ny/g, 'ñ'],
];
const SYLLABLE = /([^aiuéoeö])([yrl](?=[aiuéoeö]))?([aiuéoeö])?|[aiuéoeö]/gu;

function inSigns(word: string): string {
  const latin = word.toLowerCase();
  const heard = applied(SOUNDS, SAID[latin] ?? latin);
  const signs = [...heard.matchAll(SYLLABLE)].map(({ 0: syllable, 1: consonant, 2: behind, 3: vowel, index }) => {
    if (!consonant) return signFor(syllable, ALONE);
    const isClosing = !behind && !vowel && index > 0 && ALONE.has(heard[index - 1]);
    if (isClosing && CLOSING.has(consonant)) return signFor(consonant, CLOSING);
    const added = behind ? signFor(behind, BEHIND) : '';
    return signFor(consonant, LETTERS) + added + (vowel ? signFor(vowel, VOWELS) : SILENT);
  });
  return signs.join('');
}

const spelled = spelledWords('\\w+', inSigns);
/** "Ka-2", the second: the name of a model looks like it. */
const ORDINAL = /\bka(?=-\d)/g;

export const inSundaneseScript = (text: string): string => spelled(text.replace(ORDINAL, inSigns));
