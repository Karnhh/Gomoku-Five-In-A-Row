// How a syllable of Dzongkha is spoken, in Roman Dzongkha: the official romanization, which writes what is heard
// and not the letters. The rules are those of the "Guide to Official Dzongkha Romanization" (Dzongkha Development
// Commission, 1991): ’ in front of a high tone, ° behind a consonant without voice, ^ over a long vowel.
import type { Syllable } from '../tibetan/syllables.ts';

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
const WITH_R: Record<string, string> = {
  ...{ k: 'tr', t: 'tr', p: 'tr', kh: 'thr', th: 'thr', ph: 'thr', g: 'dr', d: 'dr', b: 'dr' },
  ...{ h: 'hr', s: 's', m: 'm', n: 'n', sh: 'sh' },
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

const LONG: Record<string, string> = { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û' };
/** Behind a, o and u an n, l, d or s that is hardly heard any more brings the tongue to the front. */
const FRONT: Record<string, string> = { a: 'ä', e: 'ê', i: 'i', o: 'ö', u: 'ü' };

function onsetOf({ before, stack }: Syllable, bright: boolean): string {
  let letters = stack.map((letter) => FOREIGN[letter] ?? letter).filter((letter, i) => !(i && letter === 'w'));
  if (letters.join() === 'l,h') return 'lh';
  let covered = before !== '';
  if (letters.length > 1 && ON_TOP.test(letters[0]) && !(letters.length === 2 && letters[1] === 'r')) {
    letters = letters.slice(1);
    covered = true;
  }
  let [sound] = letters;
  const below = letters[1];
  if (sound === 'a') return HIGH;
  if (sound === "'") return '';
  if (sound === 'b' && before === 'd') sound = BEHIND_D[below] ?? 'w';
  else if (below === 'y') sound = WITH_Y[sound]?.[bright ? 1 : 0] ?? sound;
  else if (below === 'r') sound = WITH_R[sound] ?? sound;
  else if (below === 'l') [sound, covered] = sound === 'z' ? ['d', true] : ['l', true]; // "ཟླ" is da, "བླ" ’la
  if (sound === 'w' && before) return `${HIGH}w`;
  if (VOICED.test(sound)) return covered ? sound : `${sound}${VOICELESS}`;
  return covered && SONOROUS.test(sound) ? `${HIGH}${sound}` : sound;
}

/** The vowel with what is still heard of the letters behind it. */
function rhymeOf(vowel: string, after: readonly string[]): string {
  const [last = '', second = ''] = after;
  // "གཏངམ", "ཡོདཔ", "འགྱོཝ" are short for "གཏང་མ", "ཡོད་པ", "འགྱོ་བ", and "དཀརཔོ" ends like them
  const short = /^[mpw]o?$/.exec(second)?.[0][0] ?? (after.length === 1 && last === 'w' ? 'w' : '');
  if (last.startsWith("'") && last.length > 1) return { a: 'ä', o: 'ö', u: 'ü', e: 'ê', i: 'î' }[vowel]!;
  if (short === 'w' && last === 'w') return vowel === 'u' ? 'û' : `${vowel}u`;
  const front = vowel === 'a' || vowel === 'e' ? 'e' : FRONT[vowel];
  switch (last) {
    case 'n':
      return short === 'm' ? `${front}m` : `${front}n`;
    case 'ng':
      return short === 'm' ? `${vowel}m` : `${vowel}ng`;
    case 'g':
      return short ? `${vowel}${short}` : vowel === 'a' ? 'â' : vowel;
    case 'b':
      return `${vowel}p`;
    case 'm':
    case 'k':
    case 'p':
    case 'sh':
      return `${vowel}${last}`;
    case 'd':
    case 's':
    case 'l':
      return (vowel === 'e' && last === 'l' ? 'e' : FRONT[vowel]) + (short === 'w' ? 'wa' : short);
    case 'r':
      return LONG[vowel] + (short === 'w' ? 'wa' : short);
    default:
      return vowel;
  }
}

/** A syllable by the rules. What people say in another way is in words.json. */
export function soundOf(syllable: Syllable, long = false): string {
  const { vowel, after } = syllable;
  const rhyme = long ? LONG[vowel] + rhymeOf(vowel, after).slice(1) : rhymeOf(vowel, after);
  return onsetOf(syllable, /^[eiäöüêî]/.test(rhyme)) + rhyme;
}
