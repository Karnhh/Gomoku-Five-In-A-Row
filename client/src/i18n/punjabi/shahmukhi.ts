// Punjabi in Shahmukhi, the Perso-Arabic letters of Pakistan. Rules write the sounds; shahmukhi.json has the words that
// came from Arabic, Persian and English with the letters they have there, and the words that Lahore says for some that
// India took from Sanskrit: "ਵਿਸ਼ਲੇਸ਼ਣ" is تجزیہ.
import { turned } from '../rightToLeft.ts';
import lexicon from './shahmukhi.json' with { type: 'json' };

const H = 'ھ'; // breath behind another consonant
// prettier-ignore
const LETTERS: Record<string, string> = {
  ਕ: 'ک', ਖ: 'ک' + H, ਗ: 'گ', ਘ: 'گ' + H, ਙ: 'ن', ਚ: 'چ', ਛ: 'چ' + H, ਜ: 'ج', ਝ: 'ج' + H, ਞ: 'ن',
  ਟ: 'ٹ', ਠ: 'ٹ' + H, ਡ: 'ڈ', ਢ: 'ڈ' + H, ਣ: 'ن', ਤ: 'ت', ਥ: 'ت' + H, ਦ: 'د', ਧ: 'د' + H, ਨ: 'ن',
  ਪ: 'پ', ਫ: 'پ' + H, ਬ: 'ب', ਭ: 'ب' + H, ਮ: 'م', ਯ: 'ی', ਰ: 'ر', ਲ: 'ل', ਵ: 'و', ੜ: 'ڑ', ਸ: 'س', ਹ: 'ہ',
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
// prettier-ignore
const AT_START: Record<string, string> = {
  ਅ: 'ا', ਆ: 'آ', ਇ: 'ا', ਈ: 'ای', ਉ: 'ا', ਊ: 'او', ਏ: 'ای', ਐ: 'ای', ਓ: 'او', ਔ: 'او',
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

/** A letter in its word, with the ones beside it. */
interface Place {
  letter: string;
  before: string | undefined;
  next: string | undefined;
  /** only a nasal dot can still follow */
  isLast: boolean;
}

/** The nasal dots are an n, or an m before the lips: ਲੰਬਾ لمبا. A letter they double is written once: ਮੰਨੀ منی. */
function nasalOf(sign: string, next: string | undefined): string {
  if (!next) return 'ں';
  if (/[ਨਮਣ]/.test(next)) return '';
  return sign === 'ੰ' && /[ਪਫਬ]/.test(next) ? 'م' : 'ن';
}

/** A long e at the end of a word is written broad, but not under a nasal dot. */
function signOf(vowel: string, isLast: boolean, nasal: string | undefined): string {
  if (!isLast || !/[ੇੈ]/.test(vowel)) return SIGNS[vowel];
  return nasal ? 'ی' : 'ے';
}

/** Signs that change the letter beside them and are no sound of their own. */
const SILENT = [NUKTA, '੍', 'ੱ'];

function writtenAs({ letter, before, next, isLast }: Place): string {
  if (SILENT.includes(letter)) return '';
  if (letter === 'ਹ' && before === '੍') return H;
  if (letter in LETTERS) return next === NUKTA ? DOTTED[letter] : LETTERS[letter];
  if (NASAL.test(letter)) return nasalOf(letter, next);
  if (letter in SIGNS) return signOf(letter, isLast, next);
  if (before === undefined) return AT_START[letter] + (letter === 'ਏ' && !next ? 'ے' : '');
  return afterVowel({ letter, before, next, isLast });
}

function byRules(word: string, start = 0): string {
  const letters = [...word];
  const places = letters.map((letter, i) => ({
    letter,
    before: letters[i - 1],
    next: letters[i + 1],
    isLast: i === letters.length - 1 || (i === letters.length - 2 && NASAL.test(letters[i + 1])),
  }));
  return places.slice(start).map(writtenAs).join('');
}

/** A vowel behind another one: ਆਇਆ آیا, ਕਿਉਂ کیوں, ਗਏ گئے, ਪੜ੍ਹੀਏ پڑھیے. */
function afterVowel({ letter, before, next, isLast }: Place & { before: string }): string {
  if (!(letter in BEHIND)) throw new Error(`No Shahmukhi letter for ${letter}`);
  if (letter === 'ਇ' && next === 'ਆ') return '';
  if (letter === 'ਆ' && /[ਿਇ]/.test(before)) return 'یا';
  if (letter === 'ਆ' && before === 'ੁ') return 'وا';
  if (before === 'ਿ' && /[ਉਊਓ]/.test(letter)) return 'یو';
  if (letter === 'ਏ' && isLast && before === 'ੀ') return 'ے';
  if (letter === 'ਏ' && isLast) return next ? 'ئی' : 'ئے';
  return BEHIND[letter];
}

/** A stem with what follows it. "حصہ" keeps the h of Persian only when nothing else does: حصے, حصیاں */
function joined(stem: string, ending: string): string {
  if (!stem.endsWith('ہ') || !ending) return stem + ending;
  return ending === 'ا' ? stem : stem.slice(0, -1) + ending;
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
  return joined(instead, byRules(word, [...start].length));
}

/** Words, also two with a hyphen: ਕਦਮ-ਕਦਮ. */
const WORD = /\p{Script=Gurmukhi}+(?:-\p{Script=Gurmukhi}+)*/gu;

export function inShahmukhi(text: string): string {
  let written = turned(text.normalize('NFD')).replace(YOU_ARE, 'او').replace(WE_ARE, 'آں');
  for (const [phrase, instead] of PHRASES) written = written.replaceAll(phrase, instead);
  return written
    .replace(WORD, wordOf)
    .replace(OBLIQUE, (noun: string) => `${noun.slice(0, -1)}ے`)
    .replaceAll('।', '۔')
    .normalize('NFC');
}
