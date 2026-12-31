// Azerbaijani in Arabic letters, as it is written in Iran, where most of its speakers live. Rules write the sounds;
// arabic.json has the words from Arabic and Persian, which keep the letters they have there.
import { ABBREVIATIONS, NAMES } from '../properNames.ts';
import { turned } from '../rightToLeft.ts';
import lexicon from './arabic.json' with { type: 'json' };
import { isVowel, small, spelledFromLatin } from './letters.ts';

// prettier-ignore
const CONSONANTS: Record<string, string> = {
  b: 'ب', c: 'ج', ç: 'چ', d: 'د', f: 'ف', g: 'گ', ğ: 'غ', h: 'ه', x: 'خ', j: 'ژ', k: 'ک', q: 'ق', l: 'ل', m: 'م',
  n: 'ن', p: 'پ', r: 'ر', s: 'س', ş: 'ش', t: 'ت', v: 'و', y: 'ی', z: 'ز',
};
/** A vowel at the start of a word. */
// prettier-ignore
const AT_START: Record<string, string> = {
  a: 'آ', ə: 'ا', e: 'ائ', ı: 'ای', i: 'ای', o: 'او', ö: 'اؤ', u: 'او', ü: 'اۆ',
};
/** Behind another letter. The most frequent vowel, ə, is not written there. */
const BEHIND: Record<string, string> = { a: 'ا', ə: '', e: 'ئ', ı: 'ی', i: 'ی', o: 'و', ö: 'ؤ', u: 'و', ü: 'و' };

/** Keeps the h that stands for a final ə apart from the ending behind it: نقطه‌ده. */
const APART = '\u200c';
/** Endings of a noun or a verb whose stem ends in ə. */
const ENDING = /^(?:lər|s[iə]|yə|yi|nin?$|də|dir|l[iə]|siz|miz|niz|yik|yən|cə$)/;

/** "nəşriyyat" has a double y only in the north, and a k that is y there between vowels is g: "birliyi", بیرلیگی. */
const southern = (word: string): string =>
  word.replaceAll('iyy', 'iy').replace(/(?<=[aeəıioöuü][^aeəıioöuü]*[ldç][iü])y(?=[iüə])|(?<=cə)y(?=i)/g, 'g');

/** The longest first. */
const STEMS = Object.entries(lexicon.stems)
  .map(([stem, written]) => [southern(stem), written] as const)
  .sort(([a], [b]) => b.length - a.length);
/** Words that are written in their own way as a whole. */
const WORDS = new Map(Object.entries(lexicon.words));

/** The letters of a word from `start` on, by rules. */
function byRules(word: string, start = 0): string {
  const letters = [...word];
  return letters
    .map((letter, i) => {
      if (i < start) return '';
      const before = letters.slice(0, i);
      const next = letters[i + 1];
      if (letter in CONSONANTS) return CONSONANTS[letter];
      if (i === 0) return AT_START[letter];
      if (letter === 'ə') {
        if (!next) return 'ه';
        return before.some(isVowel) && ENDING.test(word.slice(i + 1)) ? `ه${APART}` : '';
      }
      // "funksiya" has one ی; ü has its sign in the first syllable only, as most people write it
      if (letter === 'i' && next === 'y' && isVowel(letters[i + 2])) return '';
      if (letter === 'ü' && !before.some(isVowel)) return 'ۆ';
      return BEHIND[letter];
    })
    .join('');
}

/** A word as arabic.json has it, or its stem, or by rules. */
function wordOf(latin: string): string {
  const known = WORDS.get(small(latin));
  if (known) return known;
  const word = southern(small(latin));
  const stem = STEMS.find(([start]) => word.startsWith(start));
  if (!stem) return byRules(word);
  const [start, written] = stem;
  const ending = byRules(word, start.length);
  return written + (written.endsWith('ه') && ending ? APART : '') + ending;
}

/** An ending behind a name, a number or a sign, which keep their letters: "Google-a", but not "gemini-3.5-flash". */
const ON_A_NAME = new RegExp(
  `(?<=${NAMES}|${ABBREVIATIONS}|(?<!\\p{L})[A-Zbkm]|[\\dα-ω⁰¹²³⁴-⁹₀-₉ᵐ)])-(?!flash|lite|preview)(\\p{Script=Latin}+)`,
  'gu',
);

const ending = (_: string, letters: string): string => `-${byRules(`a${small(letters)}`, 1)}`;

const spelled = spelledFromLatin(wordOf);

/** An Azerbaijani text in Arabic letters. */
export const inArabic = (text: string): string => turned(spelled(text.replace(ON_A_NAME, ending)));
