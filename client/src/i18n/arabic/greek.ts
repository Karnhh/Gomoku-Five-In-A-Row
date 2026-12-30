// Arabic in Greek letters, spelled like the Damascus Psalm Fragment, a psalm in Arabic from the first centuries
// of Islam. Its rules are those Ahmad Al-Jallad worked out in "The Damascus Psalm Fragment" (2020, chapter 2):
// an a is ε unless a deep sound is beside it, "al" is always ελ, and h is an upsilon with a rough breathing.
import { leftToRight } from './latin.ts';
import { eachWord, type Reading } from './reading.ts';

// prettier-ignore
const CONSONANTS: Record<string, string> = {
  "'": '', b: 'β', t: 'τ', v: 'θ', j: 'γ', H: 'χ', x: 'χ', d: 'δ', '*': 'δ', r: 'ρ', z: 'ζ', s: 'σ', $: 'χ',
  S: 'σ', D: 'δ', T: 'τ', Z: 'δ', E: 'γ', g: 'γ', f: 'φ', q: 'κ', k: 'κ', l: 'λ', m: 'μ', n: 'ν', h: 'ὑ',
  w: 'ο', y: 'ἱ',
};
const VOWEL = /[aiuAIU]/;

/** The place of the vowel that has the stress: the last heavy syllable before the end, else the first one. */
function stressed(sound: string): number {
  const vowels = [...sound.matchAll(/[aiuAIU]/g)].map(({ index }) => index);
  const heavy = (at: number, i: number) => /[AIU]/.test(sound[at]) || (vowels[i + 1] ?? sound.length) - at > 2;
  const last = vowels.length - 1;
  if (heavy(vowels[last], last) && /[AIU].$|[^aiuAIU]{2}$/.test(sound)) return vowels[last];
  for (let i = last - 1; i > 0; i--) if (heavy(vowels[i], i)) return vowels[i];
  return vowels[0];
}

/** A sound in its word, with the ones beside it ('' at the ends). */
interface Place {
  sound: string;
  before: string;
  next: string;
  /** the one after the next */
  after: string;
  isFirst: boolean;
  isLast: boolean;
  isStressed: boolean;
}

/** An a beside a deep sound. */
const isDark = ({ before, next, isFirst }: Place): boolean =>
  /[SDTZqxg]/.test(before + next) || /[EH]/.test(before) || (isFirst && !/[sz$]/.test(next));

/** The w is written with the a before it. */
const joinsW = (next: string, after: string): boolean => next === 'w' && !VOWEL.test(after);

/** How a vowel is written, by its place. */
const VOWELS: Record<string, (place: Place) => string> = {
  a(place) {
    if (joinsW(place.next, place.after)) return isDark(place) ? 'αυ' : 'ευ';
    return isDark(place) ? 'α' : 'ε';
  },
  A: (place) => (isDark(place) ? 'ά' : 'έ'),
  i({ isFirst, before, after }) {
    if (isFirst) return 'ἱ';
    if (before === 'y') return '';
    return VOWEL.test(after) ? 'η' : 'ι';
  },
  I: () => 'ί',
  u({ before, isStressed }) {
    if (before === 'h') return '';
    return isStressed ? 'ου' : 'υ';
  },
  U: () => 'οῦ',
};

/** A consonant by its place; nothing for one that is written with its neighbor. */
function consonantOf({ sound, before, next, isLast }: Place): string {
  if (before === 'a' && joinsW(sound, next)) return '';
  // doubled, which is not written at the end of a word
  if (sound === before && (/[wy]/.test(sound) || isLast)) return '';
  return CONSONANTS[sound];
}

/** A word by its sounds. */
function greekWord(word: string): string {
  const stress = stressed(word);
  const written = [...word].map((sound, i) => {
    const place: Place = {
      sound,
      before: word[i - 1] ?? '',
      next: word[i + 1] ?? '',
      after: word[i + 2] ?? '',
      isFirst: i === 0,
      isLast: i === word.length - 1,
      isStressed: i === stress,
    };
    return sound in VOWELS ? VOWELS[sound](place) : consonantOf(place);
  });
  return written.join('').replace(/^ὑέ/, 'ἁ').replace(/σ$/, 'ς');
}

/** What is heard behind the word itself. */
function endingOf({ sound, feminine, joined, an }: Reading): string {
  if (feminine && !sound.endsWith('t')) return joined ? 't' : 'h';
  if (!an) return '';
  return sound.endsWith('I') ? 'yA' : 'A';
}

/** The short words in front, also with "al" behind them. */
// prettier-ignore
const SMALL: Record<string, string> = {
  wa: 'οα', wal: 'οελ', fa: 'φα', fal: 'φελ', bi: 'βη', bil: 'βιλ', ka: 'κε', kal: 'κελ',
  li: 'λη', lil: 'λιλ', la: 'λε', sa: 'σε', al: 'ελ',
};

/** The same with the short words in front of it and its ending. */
function greekOf(reading: Reading): string {
  const small = reading.before.join('-').replace(/([ai])-al$/, '$1l');
  const start = small ? small.split('-').map((word) => SMALL[word]) : [];
  return start.join('') + greekWord(reading.sound + endingOf(reading));
}

/** In Greek letters, which had no capitals of their own yet. */
export const inGreek = (text: string): string => eachWord(leftToRight(text), greekOf);
