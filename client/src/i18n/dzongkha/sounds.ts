// How a syllable of Dzongkha is spoken, in Roman Dzongkha: the official romanization, which writes what is heard
// and not the letters. The rules are those of the "Guide to Official Dzongkha Romanization" (Dzongkha Development
// Commission, 1991): ’ in front of a high tone, ° behind a consonant without voice, ^ over a long vowel.
import type { Syllable } from '../tibetan/syllables.ts';

// The marks of a high tone, and of a consonant without voice.
const HIGH = '’';
const VOICELESS = '°';

/** A letter with y below it. In front of a bright vowel the y is not heard. */
const WITH_Y: Record<string, [plain: string, bright: string]> = {
  k: ['c', 'k'],
  kh: ['ch', 'kh'],
  g: ['j', 'g'],
  p: ['pc', 'pc'],
  ph: ['pch', 'pch'],
  b: ['bj', 'bj'],
  m: ['ny', 'ny'],
};
/** A letter with r below it. */
// prettier-ignore
const WITH_R: Record<string, string> = {
  k: 'tr', t: 'tr', p: 'tr', kh: 'thr', th: 'thr', ph: 'thr', g: 'dr', d: 'dr', b: 'dr',
  h: 'hr', s: 's', m: 'm', n: 'n', sh: 'sh',
};
/** What is heard of a b with d in front: "དབང" is wang, "དབྱར" is yar. */
const BEHIND_D: Record<string, string> = { y: 'y', r: 'r' };
/** They lose their voice when they stand alone, and keep it behind or below another letter. */
const VOICED = /^(?:g|j|d|b|bj|dr|zh|z)$/;
/** They have a high tone behind or below another letter, and a low one alone. */
const SONOROUS = /^(?:ng|ny|n|m|y|w|l)$/;
/** Letters that can stand on top of another one. */
const ON_TOP = /^[rls]$/;
/** The letters for the sounds of English and Hindi. */
const FOREIGN: Record<string, string> = { T: 't', Th: 'th', D: 'd', N: 'n', Sh: 'sh' };

/** Long vowels. */
const LONG: Record<string, string> = { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û' };
/** Behind a, o and u an n, l, d or s that is hardly heard any more brings the tongue to the front. */
const FRONT: Record<string, string> = { a: 'ä', e: 'ê', i: 'i', o: 'ö', u: 'ü' };
/** The e stays open there. */
const FRONT_OPEN: Record<string, string> = { ...FRONT, e: 'e' };

/** The letter the syllable is named after, the one below it, and whether another letter stands before or above. */
interface Onset {
  sound: string;
  below: string | undefined;
  isCovered: boolean;
}

/** Finds the letter that the syllable is named after. */
function onsetLetters({ before, stack }: Syllable): Onset {
  const letters = stack.map((letter) => FOREIGN[letter] ?? letter).filter((letter, i) => !i || letter !== 'w');
  const hasTop = letters.length > 1 && ON_TOP.test(letters[0]) && !(letters.length === 2 && letters[1] === 'r');
  const [sound, below] = hasTop ? letters.slice(1) : letters;
  return { sound, below, isCovered: hasTop || before !== '' };
}

/** What a letter below another one makes of it. */
function mixed({ sound, below, isCovered }: Onset, isBright: boolean): Onset {
  if (below === 'y') return { sound: WITH_Y[sound]?.[isBright ? 1 : 0] ?? sound, below, isCovered };
  if (below === 'r') return { sound: WITH_R[sound] ?? sound, below, isCovered };
  // "ཟླ" is da, "བླ" ’la
  if (below === 'l') return { sound: sound === 'z' ? 'd' : 'l', below, isCovered: true };
  return { sound, below, isCovered };
}

/** The sound before the vowel, with its tone. */
function onsetOf(syllable: Syllable, isBright: boolean): string {
  if (syllable.stack.join() === 'l,h') return 'lh';
  const { before } = syllable;
  const letters = onsetLetters(syllable);
  if (letters.sound === 'a') return HIGH;
  if (letters.sound === "'") return '';
  const isSoftB = letters.sound === 'b' && before === 'd';
  const { sound, isCovered } = isSoftB
    ? { ...letters, sound: BEHIND_D[letters.below ?? ''] ?? 'w' }
    : mixed(letters, isBright);
  if (sound === 'w' && before) return `${HIGH}w`;
  if (VOICED.test(sound)) return isCovered ? sound : `${sound}${VOICELESS}`;
  return isCovered && SONOROUS.test(sound) ? `${HIGH}${sound}` : sound;
}

/** The ending of "of" and others, which are written with an ' and a vowel. */
export const WITH_ENDING: Record<string, string> = { ...LONG, a: 'ä', o: 'ö', u: 'ü' };

/** "གཏངམ", "ཡོདཔ", "འགྱོཝ" are short for "གཏང་མ", "ཡོད་པ", "འགྱོ་བ", and "དཀརཔོ" ends like them. */
function shortEnding([last, second = '']: readonly string[]): string {
  if (/^[mpw]o?$/.test(second)) return second[0];
  return !second && last === 'w' ? 'w' : '';
}

/** The same ending where nothing comes before it. */
const fullEnding = (short: string): string => (short === 'w' ? 'wa' : short);

/** What is heard of the letter behind the vowel, and of a short ending behind that. */
const CLOSINGS: Record<string, (vowel: string, short: string) => string> = {
  n: (vowel, short) => (vowel === 'a' ? 'e' : FRONT_OPEN[vowel]) + (short === 'm' ? 'm' : 'n'),
  ng: (vowel, short) => vowel + (short === 'm' ? 'm' : 'ng'),
  g(vowel, short) {
    if (short) return vowel + short;
    return vowel === 'a' ? 'â' : vowel;
  },
  b: (vowel) => `${vowel}p`,
  m: (vowel) => `${vowel}m`,
  k: (vowel) => `${vowel}k`,
  p: (vowel) => `${vowel}p`,
  sh: (vowel) => `${vowel}sh`,
  d: (vowel, short) => FRONT[vowel] + fullEnding(short),
  s: (vowel, short) => FRONT[vowel] + fullEnding(short),
  l: (vowel, short) => FRONT_OPEN[vowel] + fullEnding(short),
  r: (vowel, short) => LONG[vowel] + fullEnding(short),
};

/** The vowel with what is still heard of the letters behind it. */
function rhymeOf(vowel: string, after: readonly string[]): string {
  const [last = ''] = after;
  if (last.startsWith("'") && last.length > 1) return WITH_ENDING[vowel];
  const short = shortEnding(after);
  if (short === 'w' && last === 'w') return vowel === 'u' ? 'û' : `${vowel}u`;
  return CLOSINGS[last]?.(vowel, short) ?? vowel;
}

/** A syllable by the rules. What people say in another way is in words.json. */
export function soundOf(syllable: Syllable, long = false): string {
  const { vowel, after } = syllable;
  const rhyme = long ? LONG[vowel] + rhymeOf(vowel, after).slice(1) : rhymeOf(vowel, after);
  return onsetOf(syllable, /^[eiäöüêî]/.test(rhyme)) + rhyme;
}
