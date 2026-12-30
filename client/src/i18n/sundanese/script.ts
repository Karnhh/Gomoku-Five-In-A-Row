// Sundanese in its own script, in the standard of 1996 that schools and street signs of West Java use. A letter is a
// syllable with an a; signs around it change the vowel, add y, r or l behind the consonant, or close the syllable.
import { inRows, signFor } from '../letterTable.ts';
import { spelledWords } from '../spelledWords.ts';
import { ORDINAL, soundsOf, syllablesOf } from './sounds.ts';

const LETTERS = inRows(
  'k q g ŋ c j z ñ t d n p f v b m y r l w s x h',
  'ᮊ ᮋ ᮌ ᮍ ᮎ ᮏ ᮐ ᮑ ᮒ ᮓ ᮔ ᮕ ᮖ ᮗ ᮘ ᮙ ᮚ ᮛ ᮜ ᮝ ᮞ ᮟ ᮠ',
);
/** Vowels by themselves, and behind a consonant. */
const ALONE = inRows('a i u é o e ö', 'ᮃ ᮄ ᮅ ᮆ ᮇ ᮈ ᮉ');
const VOWELS = inRows('i u é o e ö', 'ᮤ ᮥ ᮦ ᮧ ᮨ ᮩ').set('a', '');
/** Below or beside the consonant before them. */
const BEHIND = inRows('y r l', 'ᮡ ᮢ ᮣ');
/** Consonants that close a syllable. */
const CLOSING = inRows('ŋ r h', 'ᮀ ᮁ ᮂ');
/** The sign that takes the vowel away. */
const SILENT = '᮪';

/** One word. */
function inSigns(word: string): string {
  const signs = syllablesOf(soundsOf(word)).map(({ alone, consonant, behind, vowel, isClosing }) => {
    if (alone) return signFor(alone, ALONE);
    if (isClosing && CLOSING.has(consonant)) return signFor(consonant, CLOSING);
    const added = behind ? signFor(behind, BEHIND) : '';
    return signFor(consonant, LETTERS) + added + (vowel ? signFor(vowel, VOWELS) : SILENT);
  });
  return signs.join('');
}

const spelled = spelledWords('\\w+', inSigns);

/** A Sundanese text in Sundanese script. */
export const inSundaneseScript = (text: string): string => spelled(text.replace(ORDINAL, inSigns));
