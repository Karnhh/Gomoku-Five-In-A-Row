// Sundanese in Cacarakan, the Javanese letters in which it was written from the 16th to the early 20th century, by the
// guide of Ilham Nurwansah. A letter is a syllable with an a; signs around it change the vowel, add y or r behind the
// consonant, or close the syllable. A consonant without a vowel has the next one below it. Words have spaces, as in the
// books printed in the 19th century.
import { inRows, signFor } from '../letterTable.ts';
import { pointedWith } from '../pointed.ts';
import { spelledWords } from '../spelledWords.ts';
import { soundsOf, SYLLABLE } from './sounds.ts';

const LETTERS = inRows('k g ŋ c j z ñ t d n p f v b m y r l w s h', 'ꦏ ꦒ ꦔ ꦕ ꦗ ꦗ꦳ ꦤ꧀ꦚ ꦠ ꦝ ꦤ ꦥ ꦥ꦳ ꦮ꦳ ꦧ ꦩ ꦪ ꦫ ꦭ ꦮ ꦱ ꦲ');
const ALONE = inRows('a i u é o e ö', 'ꦄ ꦆ ꦈ ꦌ ꦎ ꦄꦼ ꦄꦼꦴ');
const VOWELS = inRows('i u é o e ö', 'ꦶ ꦸ ꦺ ꦴ ꦼ ꦼꦴ').set('a', '');
/** Around the consonant before them. */
const BEHIND = inRows('y r', 'ꦾ ꦿ');
const CLOSING = inRows('ŋ r h', 'ꦁ ꦂ ꦃ');
/** r and l have letters that hold the vowels of "peuting" and "peting", and r has a sign below another one. */
const WITH_E = inRows('r l', 'ꦉ ꦊ');
const R_WITH_E = 'ꦽ';
const SILENT = '꧀';

/** The sign or the letter for the e or eu behind an r or l, and what is left of the vowel. */
function withE(consonant: string, behind: string, vowel: string): string | undefined {
  if (!/[eö]/.test(vowel)) return undefined;
  const rest = vowel === 'ö' ? signFor('o', VOWELS) : '';
  if (behind === 'r') return signFor(consonant, LETTERS) + R_WITH_E + rest;
  return !behind && WITH_E.has(consonant) ? signFor(consonant, WITH_E) + rest : undefined;
}

function inSigns(word: string): string {
  const heard = soundsOf(word).replace(/[qx]/g, (letter) => (letter === 'q' ? 'k' : 'ks'));
  const signs = [...heard.matchAll(SYLLABLE)].map(
    ({ 0: syllable, 1: consonant, 2: behind = '', 3: vowel = '', index }) => {
      if (!consonant) return signFor(syllable, ALONE);
      const isClosing = !behind && !vowel && index > 0 && ALONE.has(heard[index - 1]);
      if (isClosing && CLOSING.has(consonant)) return signFor(consonant, CLOSING);
      const held = withE(consonant, behind, vowel);
      if (held) return held;
      const letter = signFor(consonant, LETTERS);
      if (behind === 'l') return `${letter}${SILENT}${signFor('l', LETTERS)}${signFor(vowel, VOWELS)}`;
      return letter + (behind && signFor(behind, BEHIND)) + (vowel ? signFor(vowel, VOWELS) : SILENT);
    },
  );
  return signs.join('');
}

const spelled = spelledWords('\\w+', inSigns);
const pointed = pointedWith({ ',': '꧈', ';': '꧈', '.': '꧉' });
/** "Ka-2", the second: the name of a model looks like it. */
const ORDINAL = /\bka(?=-\d)/g;

export const inCacarakan = (text: string): string => pointed(spelled(text.replace(ORDINAL, inSigns)));
