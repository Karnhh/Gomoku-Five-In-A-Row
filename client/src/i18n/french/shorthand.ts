// French in the shorthand that Émile Duployé published in 1860 and schools taught for a century. "On écrit les sons,
// pas les lettres": every sign is a sound, and the font joins the signs of a word into one stroke. The signs are those
// of the method's own advertising card of 1912. Numbers, formulas and names stay as they are.
import { FORMULAS, MARKS } from '../markup.ts';
import { soundsOf } from './sounds.ts';

/** The place of each sign in Unicode, behind U+1BC00. */
const SIGNS: Record<string, number> = {
  ...{ p: 0x02, t: 0x03, f: 0x04, k: 0x05, l: 0x06, b: 0x07, d: 0x08, v: 0x09, g: 0x0a, r: 0x0b },
  ...{ m: 0x19, n: 0x1a, j: 0x1b, s: 0x1c, N: 0x22, S: 0x23, z: 0x25 },
  ...{ a: 0x41, o: 0x44, i: 0x46, e: 0x47, y: 0x51, 2: 0x52, u: 0x5b, W: 0x5c, U: 0x61, O: 0x62, I: 0x63, A: 0x64 },
};
/** The same small curve as i, for the end of "soleil": Unicode does not let i itself follow e or i. */
const SECOND_I = 0x48;
/** A small cross ends a sentence: a dot could be part of a sign. */
const FULL_STOP = '\u2e3c';

const NAMES =
  'Gomoku|Google|Gemini|Safari|iPhone|iPad|Apple Pencil|Apple|Mac|Desk View|Wi-Fi|Bluetooth|Ctrl|Cmd|Vercel|Fontsource|TypeScript|Web Worker|Allis|Eval|Logic-LM|Tic Tac Toe|Connect Four|Lai Sue Thai|Ram Khamhaeng|flash-lite|quiescence search|paranoid';
const SHORT = 'IA|MIN|MAX|JSON|LLM|API|JPEG|IP|POST|TRUE|FALSE|UNKNOWN';
/** Units, and single letters for a place or a number. */
const LETTERS = 'min|ms|px|\\d+e|[A-Zb-xz]';
/** What stays as it is. */
const KEPT = `${MARKS.source}|${FORMULAS.source}|(?<![\\p{L}\\d])(?:${NAMES}|${SHORT}|${LETTERS})(?![\\p{L}’])`;
const LATIN = '\\p{Script=Latin}+';
const TOKENS = new RegExp(`(${KEPT})|(${LATIN}(?:[’-](?!(?:${NAMES}|${SHORT})(?!\\p{L}))${LATIN})*)(’?)`, 'gu');

/** The words that lose their vowel, and the t of "donne-t-il", keep the sound of their letter. "c’est" is "ce est". */
const shortened = (letter: string): string => (letter === 'c' ? 's' : letter);

/** A last letter that is only heard in front of a vowel: "doit-il", "essayez-en". */
const linked = (before: string, word: string): string =>
  /^[aeiouyê]/.test(word) && /[tz]$/.test(before) && before.length > 1 ? before.at(-1)! : '';

/** The sounds of "l’adversaire" or "peut-être": what hangs together is written in one stroke. */
function strokeOf(written: string, end: string): string {
  const parts = [...written.toLowerCase().split(/(’|-)/), end];
  let sounds = '';
  for (let i = 0; i < parts.length - 1; i += 2) {
    const [word, before, link, next] = [parts[i], parts[i - 2] ?? '', parts[i - 1], parts[i + 1]];
    if (link === '-') sounds += linked(before, word);
    sounds += word.length === 1 && (next === '’' || link === '-') ? shortened(word) : soundsOf(word);
  }
  return sounds;
}

const signsOf = (sounds: string): string =>
  [...sounds]
    .map((sound, i) =>
      String.fromCodePoint(0x1bc00 + (/[ei]i/.test(sounds.slice(i - 1, i + 1)) ? SECOND_I : SIGNS[sound])),
    )
    .join('');

export const inShorthand = (text: string): string =>
  text
    .replace(TOKENS, (_, kept?: string, word = '', end = '') => kept ?? signsOf(strokeOf(word, end)) + end)
    .replace(/(?<!^\d+)\.(?=[\s<{}]|$)/g, FULL_STOP);
