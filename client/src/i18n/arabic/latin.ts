// Arabic in Latin letters as people type it in chats ("Arabizi"): digits stand for the sounds Latin lacks, by
// their looks: 2 for ء, 3 for ع, 7 for ح. Long vowels are written like short ones.
import { firstLetters, upper } from '../capitals.ts';
import { eachWord, type Reading } from './reading.ts';

const LETTERS: Record<string, string> = {
  ...{ "'": '2', v: 'th', H: '7', x: 'kh', '*': 'dh', $: 'sh', S: 's', D: 'd', T: 't', Z: 'z', E: '3', g: 'gh' },
  ...{ A: 'a', I: 'i', U: 'u' },
};

/** Names and terms that look in Latin letters as they do everywhere. */
const NAMES: Record<string, string> = {
  ...{
    mInImAks: 'minimax',
    kAmIrA: 'camera',
    kAmIrAt: 'camerat',
    rUbUt: 'robot',
    intarnit: 'internet',
    UnlAyn: 'online',
  },
  ...{ flA$: 'flash', biksil: 'pixel', biksilAt: 'pixelat', trIlyUn: 'trilyon', milyUn: 'milyon', gU: 'Go' },
  ...{ tAylAnd: 'Thailand', sUngkrAn: 'Songkran', tAnAbAtA: 'Tanabata', hAlwIn: 'Halloween', lUy: 'Loy' },
  ...{ krAvUng: 'Krathong', lAy: 'Lai', sU: 'Sue', tAy: 'Thai', rAm: 'Ram', kAmhIng: 'Khamhaeng' },
  ...{ U$abtI: 'ushabti', hIrUglIfiyya: 'hieroghlifiyya', v: 's' },
};

function latinOf({ before, sound, joined, an }: Reading): string {
  const stem = an && sound.endsWith('I') ? `${sound.slice(0, -1)}iyy` : sound;
  const word =
    NAMES[stem] ??
    stem
      .replace(/([vx*$g])\1/g, '$1') // "ta2akhur", not "ta2akhkhur"
      .replace(/[^a-z]|[vxg]/g, (sign) => LETTERS[sign] ?? sign);
  const start = before.join('-').replace(/([ai])-al$/, '$1l'); // "bil-ruq3a"
  const whole = `${start}${start ? '-' : ''}${word}${joined && !word.endsWith('t') ? 't' : ''}${an ? 'an' : ''}`;
  return whole.replace(/^wa-/, 'wa ').replace(/(^|[ -])sa-/, '$1sa');
}

const SIGNS: Record<string, string> = { '،': ',', '؛': ';', '؟': '?', '→': '←', '←': '→', '«': '“', '»': '”' };

/** A part of a text that reads from left to right already, such as a formula. Its arrows are right as they are. */
const ISOLATED = /\u2066([^\u2069]*)\u2069|[،؛؟→←«»]/g;

/** The marks of a text for a page that reads from left to right, and a space behind "wa" before a digit: "wa 6". */
export const leftToRight = (text: string): string =>
  text
    .replace(ISOLATED, (sign, formula: string | undefined) => formula ?? SIGNS[sign])
    .replace(/(?<![\u0621-\u0652])و(?=[^\s\u0621-\u0652])/g, 'و ');

/** In Latin letters, with capitals where a sentence starts. */
export function inLatin(text: string, english = ''): string {
  const turned = leftToRight(text).replaceAll('إكس أو', 'XO');
  const starts = new Set([...turned.matchAll(firstLetters(english, '[\u0621-\u0652]'))].map(({ index }) => index));
  return eachWord(turned, (word, at) => {
    const latin = latinOf(word);
    return starts.has(at) ? latin.replace(/^\p{L}/u, upper) : latin;
  });
}
