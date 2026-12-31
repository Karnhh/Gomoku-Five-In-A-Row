// How the Arabic texts are read aloud. Arabic leaves out its short vowels, and the scripts that need them (Latin,
// Greek) or that need to know which letters are vowels (Safaitic, South Arabian, Nabataean) get them from here.
import readings from './readings.json' with { type: 'json' };

/**
 * One word as it is heard at the end of a phrase, without the endings of its case.
 *
 * Every sound is one letter: a i u, long A I U, and for the consonants ' b t v(ث) j H x d *(ذ) r z s $(ش) S D T Z
 * E(ع) g(غ) f q k l m n h w y. A word that starts with a vowel starts with a hamza.
 */
export interface Reading {
  /** As the text has it. */
  written: string;
  /** Short words written together with it, in order: wa, fa, bi, ka, li, sa, al. */
  before: string[];
  /** The word itself. */
  sound: string;
  /** Ends in ة. */
  feminine: boolean;
  /** Its ة is heard as a t, because the word belongs to the next one. */
  joined: boolean;
  /** Ends in ًا, an "an" that is not part of `sound`. */
  an: boolean;
}

const LETTERS = '\u0621-\u0652';
const WORD = new RegExp(`[${LETTERS}]+`, 'gu');
const MARKS = /[\u064b-\u0652]/g;
/** What can stand in front of a word, the shortest first: "وبالرقعة" is wa-bi-al-ruqEa. */
const BEFORE = ['', 'و', 'ف']
  .flatMap((and) => [and, `${and}ب`, `${and}ك`, `${and}ل`, `${and}ال`, `${and}بال`, `${and}كال`, `${and}لل`])
  .filter(Boolean)
  .sort((a, b) => a.length - b.length);
/** How the short words sound. */
const SOUNDS: Record<string, string> = { و: 'wa', ف: 'fa', ب: 'bi', ك: 'ka', ل: 'li' };

/** The short words that a beginning is made of, by their sounds. */
const soundsOf = (letters: string): string[] =>
  letters
    .replace('لل', 'لال')
    .split(/(ال)|/u)
    .filter(Boolean)
    .map((part) => SOUNDS[part] ?? 'al');

// readings.json: words, pairs of words that are read in their own way together, and nouns that belong to the next word.
const words = new Map(Object.entries(readings.words));
const pairs = new Map(Object.entries(readings.pairs).map(([pair, sound]) => [pair, sound.split(' ')]));
const joined = new Set(readings.joined);
/** A word without the marks on its letters. */
const bare = (word: string): string => word.replace(MARKS, '');

// The word next to a place in the text, if only a space is between them.
const wordAfter = (rest: string): string =>
  bare(rest.match(/^ (\S+)/u)?.[1].match(/^[\u0621-\u0652]+|^[A-Z][a-z]+/u)?.[0] ?? '');
const wordBefore = (start: string): string => bare(start.match(new RegExp(`([${LETTERS}]+) $`, 'u'))?.[1] ?? '');

/** Words that are read in two ways: before a verb "أن" is an and "من" is man (who), else anna and min (from). */
function byNeighbor(word: string, next: string): string | undefined {
  if (word === 'أن') return /^[يتن]/.test(next) ? 'an' : 'anna';
  if (word === 'من') return /^ي|^(?:لا|فاز|هو|لعب|في)$/.test(next) ? 'man' : 'min';
  if (word === 'آخر') return /^(?:خصم|لاعب|تغيير|إجابة|اتصال|تحديث|نقلة)$/.test(next) ? 'Axir' : 'Axar';
  if (word === 'أي') return /^(?:الطرف|نحو|متابعة)$/.test(next) ? 'ay' : 'ayy';
  return words.get(word);
}

/** The sounds of a word and of the short words in front of it. */
function find(word: string, next: string): string[] | undefined {
  const whole = byNeighbor(word, next);
  if (whole) return whole.split('-');
  for (const letters of BEFORE) {
    const sound = word.startsWith(letters) && byNeighbor(word.slice(letters.length), next);
    if (sound) return [...soundsOf(letters), ...sound.split('-')];
  }
  return undefined;
}

/** Reads one word, with what stands before and behind it in the text. */
function read(written: string, start: string, rest: string): Reading {
  const word = bare(written);
  const next = wordAfter(rest);
  const parts =
    pairs.get(`${word} ${next}`)?.[0].split('-') ?? pairs.get(`${wordBefore(start)} ${word}`)?.[1].split('-');
  const an = /ًا$/.test(written);
  const found = parts ?? find(an ? word.slice(0, -1) : word, next);
  if (!found) throw new Error(`readings.json has no "${written}"`);
  const before = found.slice(0, -1);
  const feminine = word.endsWith('ة');
  // "رقعة التحليل", "قيمة {node}", "حصة API": a noun without "al" that belongs to what follows
  const belongs =
    /^ (?:ال|[«“\u2066{\dA-Zα]|[a-z]+-)/u.test(rest) || joined.has(`${word.replace(/^[وفبكل](?=.{4})/u, '')} ${next}`);
  const owns = belongs || joined.has(`${word} ${next}`);
  return {
    written,
    before,
    sound: found[found.length - 1],
    feminine,
    joined: feminine && !before.includes('al') && owns,
    an,
  };
}

/** The text with every Arabic word written by `write`. */
export const eachWord = (text: string, write: (word: Reading, at: number) => string): string =>
  text.replace(WORD, (word, at: number) => write(read(word, text.slice(0, at), text.slice(at + word.length)), at));
