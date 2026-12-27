// Arabic in Greek letters, spelled like the Damascus Psalm Fragment, a psalm in Arabic from the first centuries
// of Islam. Its rules are those Ahmad Al-Jallad worked out in "The Damascus Psalm Fragment" (2020, chapter 2):
// an a is ε unless a deep sound is beside it, "al" is always ελ, and h is an upsilon with a rough breathing.
import { leftToRight } from './latin.ts';
import { eachWord, type Reading } from './reading.ts';

const CONSONANTS: Record<string, string> = {
  ...{ "'": '', b: 'β', t: 'τ', v: 'θ', j: 'γ', H: 'χ', x: 'χ', d: 'δ', '*': 'δ', r: 'ρ', z: 'ζ', s: 'σ', $: 'χ' },
  ...{ S: 'σ', D: 'δ', T: 'τ', Z: 'δ', E: 'γ', g: 'γ', f: 'φ', q: 'κ', k: 'κ', l: 'λ', m: 'μ', n: 'ν', h: 'ὑ' },
  ...{ w: 'ο', y: 'ἱ' },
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

function greekWord(sound: string): string {
  const stress = stressed(sound);
  let greek = '';
  for (let i = 0; i < sound.length; i++) {
    const [last = '', letter, next = '', after = ''] = [sound[i - 1], sound[i], sound[i + 1], sound[i + 2]];
    if (letter === 'a' || letter === 'A') {
      const dark = /[SDTZqxg]/.test(last + next) || /[EH]/.test(last) || (i === 0 && !/[sz$]/.test(next));
      if (letter === 'A') greek += dark ? 'ά' : 'έ';
      else if (next === 'w' && !VOWEL.test(after)) greek += dark ? 'αυ' : 'ευ';
      else greek += dark ? 'α' : 'ε';
    } else if (letter === 'i') {
      if (i === 0) greek += 'ἱ';
      else if (last !== 'y') greek += VOWEL.test(after) && next ? 'η' : 'ι';
    } else if (letter === 'I') greek += 'ί';
    else if (letter === 'U') greek += 'οῦ';
    else if (letter === 'u') {
      if (last !== 'h') greek += i === stress ? 'ου' : 'υ';
    } else if (letter === 'w' && last === 'a' && !VOWEL.test(next)) continue;
    else if (letter === last && (/[wy]/.test(letter) || i === sound.length - 1)) continue;
    else greek += CONSONANTS[letter];
  }
  return greek.replace(/^ὑέ/, 'ἁ').replace(/σ$/, 'ς');
}

function greekOf({ before, sound, feminine, joined, an }: Reading): string {
  const end = feminine && !sound.endsWith('t') ? (joined ? 't' : 'h') : an ? (sound.endsWith('I') ? 'yA' : 'A') : '';
  const word = greekWord(sound + end);
  const start = before
    .join('-')
    .replace(/([ai])-al$/, '$1l')
    .replace(/^al$/, 'al');
  if (!start) return word;
  const small = start
    .split('-')
    .map(
      (part) =>
        ({ wa: 'οα', wal: 'οελ', fa: 'φα', fal: 'φελ', bi: 'βη', bil: 'βιλ', ka: 'κε', kal: 'κελ' })[part] ??
        { li: 'λη', lil: 'λιλ', la: 'λε', sa: 'σε', al: 'ελ' }[part]!,
    );
  return small.join('') + word;
}

/** In Greek letters, which had no capitals of their own yet. */
export const inGreek = (text: string): string => eachWord(leftToRight(text), greekOf);
