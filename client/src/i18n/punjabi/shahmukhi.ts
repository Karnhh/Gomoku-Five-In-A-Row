// Punjabi in Shahmukhi, the Perso-Arabic letters of Pakistan. Rules write the sounds; shahmukhi.json has the words that
// came from Arabic, Persian and English with the letters they have there, and the words that Lahore says for some that
// India took from Sanskrit: "ਵਿਸ਼ਲੇਸ਼ਣ" is تجزیہ.
import { turned } from '../rightToLeft.ts';
import lexicon from './shahmukhi.json' with { type: 'json' };

const H = 'ھ'; // breath behind another consonant
const LETTERS: Record<string, string> = {
  ...{ ਕ: 'ک', ਖ: 'ک' + H, ਗ: 'گ', ਘ: 'گ' + H, ਙ: 'ن', ਚ: 'چ', ਛ: 'چ' + H, ਜ: 'ج', ਝ: 'ج' + H, ਞ: 'ن' },
  ...{ ਟ: 'ٹ', ਠ: 'ٹ' + H, ਡ: 'ڈ', ਢ: 'ڈ' + H, ਣ: 'ن', ਤ: 'ت', ਥ: 'ت' + H, ਦ: 'د', ਧ: 'د' + H, ਨ: 'ن' },
  ...{ ਪ: 'پ', ਫ: 'پ' + H, ਬ: 'ب', ਭ: 'ب' + H, ਮ: 'م', ਯ: 'ی', ਰ: 'ر', ਲ: 'ل', ਵ: 'و', ੜ: 'ڑ', ਸ: 'س', ਹ: 'ہ' },
};
/** Letters with a dot below them, for sounds of Persian. */
const DOTTED: Record<string, string> = { ਸ: 'ش', ਖ: 'خ', ਗ: 'غ', ਜ: 'ز', ਫ: 'ف', ਲ: 'ل' };
/** Behind a consonant. A short vowel is not written. */
const SIGNS: Record<string, string> = {
  'ਾ': 'ا',
  'ਿ': '',
  'ੀ': 'ی',
  'ੁ': '',
  'ੂ': 'و',
  'ੇ': 'ی',
  'ੈ': 'ی',
  'ੋ': 'و',
  'ੌ': 'و',
};
const AT_START: Record<string, string> = {
  ...{ ਅ: 'ا', ਆ: 'آ', ਇ: 'ا', ਈ: 'ای', ਉ: 'ا', ਊ: 'او', ਏ: 'ای', ਐ: 'ای', ਓ: 'او', ਔ: 'او' },
};
const BEHIND: Record<string, string> = { ਅ: '', ਆ: 'ا', ਇ: 'ئ', ਈ: 'ئی', ਉ: 'ؤ', ਊ: 'ؤ', ਏ: 'ئی', ਓ: 'ؤ' };
const NASAL = /[ਂੰ]/;
const NUKTA = '\u0a3c';

/** The entries with the dots of their letters apart, as the rules see them, the longest first. */
const entriesOf = (table: Record<string, string>) =>
  Object.entries(table)
    .map(([word, written]) => [word.normalize('NFD'), written] as const)
    .sort(([a], [b]) => b.length - a.length);
const PHRASES = entriesOf(lexicon.phrases);
/** Beginnings of words. What follows is written by the rules: ਤਸਵੀਰਾਂ is تصویر + اں. */
const STEMS = entriesOf(lexicon.stems);
const WORDS = new Map(entriesOf(lexicon.words));
/** Nouns that end in a consonant in Gurmukhi and change here before a word such as "of": تجزیہ, تجزیے دا */
const OBLIQUE = new RegExp(
  `(${lexicon.oblique.join('|')})(?= (?:د[اےی]|دیاں|لئی|نوں|توں|وچ|وچوں|اتے|نال|ول|وال[اےی])(?!\\p{L}))`,
  'gu',
);
/** "ਦੇਵੇਗਾ" is written in two words. */
const FUTURE = /(?<=[ੇੋਣ]|ਾਂ)(?=ਗ(?:ਾ|ੀ|ੇ|ੀਆਂ)$)/;
/** "ਤੁਸੀਂ ਖੇਡ ਸਕਦੇ ਹੋ", "ਅਸੀਂ ਚੁਣਦੇ ਹਾਂ": the verb "to be" as it is said in Lahore. */
const YOU_ARE = /(?<=\p{Script=Gurmukhi}(?:ਦੇ|ਹੇ) )ਹੋ(?!\p{Script=Gurmukhi})/gu;
const WE_ARE = /(?<=\p{Script=Gurmukhi}ਦੇ )ਹਾਂ(?!\p{Script=Gurmukhi})/gu;

function byRules(word: string, start = 0): string {
  const letters = [...word];
  let written = '';
  letters.forEach((letter, i) => {
    if (i < start) return;
    const before = letters[i - 1];
    const next = letters[i + 1];
    const isLast = !next || (NASAL.test(next) && !letters[i + 2]);
    if (letter === NUKTA || letter === '੍' || letter === 'ੱ') return;
    if (letter === 'ਹ' && before === '੍') written += H;
    else if (letter in LETTERS) written += next === NUKTA ? DOTTED[letter] : LETTERS[letter];
    // Doubled letters are written once: ਮੰਨੀ منی, ਲੰਮੀ لمی. Before the lips it is an m: ਲੰਬਾ لمبا.
    else if (NASAL.test(letter))
      written += !next ? 'ں' : /[ਨਮਣ]/.test(next) ? '' : letter === 'ੰ' && /[ਪਫਬ]/.test(next) ? 'م' : 'ن';
    else if (/[ੇੈ]/.test(letter) && isLast) written += next ? 'ی' : 'ے';
    else if (letter in SIGNS) written += SIGNS[letter];
    else if (i === 0) written += AT_START[letter] + (letter === 'ਏ' && !next ? 'ے' : '');
    else written += afterVowel(letter, before, next, isLast);
  });
  return written;
}

/** A vowel behind another one: ਆਇਆ آیا, ਕਿਉਂ کیوں, ਗਏ گئے, ਪੜ੍ਹੀਏ پڑھیے. */
function afterVowel(letter: string, before: string, next: string | undefined, isLast: boolean): string {
  if (!(letter in BEHIND)) throw new Error(`No Shahmukhi letter for ${letter}`);
  if (letter === 'ਇ' && next === 'ਆ') return '';
  if (letter === 'ਆ' && /[ਿਇ]/.test(before)) return 'یا';
  if (before === 'ਿ' && /[ਉਊਓ]/.test(letter)) return 'یو';
  if (before === 'ੁ' && letter === 'ਆ') return 'وا';
  if (letter === 'ਏ' && isLast) return before === 'ੀ' ? 'ے' : next ? 'ئی' : 'ئے';
  return BEHIND[letter];
}

function wordOf(word: string): string {
  const known = WORDS.get(word);
  if (known) return known;
  if (word.includes('-')) return word.split('-').map(wordOf).join(' ');
  const [first, ending] = word.split(FUTURE);
  if (ending) return `${wordOf(first)} ${byRules(ending)}`;
  const stem = STEMS.find(([start]) => word.startsWith(start));
  if (!stem) return byRules(word);
  const [start, instead] = stem;
  const rest = byRules(word, [...start].length);
  // "حصہ" keeps the h of Persian only when nothing else follows: حصے, حصیاں
  return instead.endsWith('ہ') && rest ? (rest === 'ا' ? instead : instead.slice(0, -1) + rest) : instead + rest;
}

/** Words, also two with a hyphen: ਕਦਮ-ਕਦਮ. */
export const WORD = /\p{Script=Gurmukhi}+(?:-\p{Script=Gurmukhi}+)*/gu;

export function inShahmukhi(text: string): string {
  let written = turned(text.normalize('NFD')).replace(YOU_ARE, 'او').replace(WE_ARE, 'آں');
  for (const [phrase, instead] of PHRASES) written = written.replaceAll(phrase, instead);
  return written
    .replace(WORD, wordOf)
    .replace(OBLIQUE, (noun: string) => `${noun.slice(0, -1)}ے`)
    .replaceAll('।', '۔')
    .normalize('NFC');
}
