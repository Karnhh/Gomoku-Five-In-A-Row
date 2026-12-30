// Hausa in Ajami, the Arabic letters in which it has been written for centuries, on the bank notes of Nigeria too. There
// is no one standard; this is the hand of printed books (Hafs). Long vowels are always written, and Latin letters do not
// show them: lengths.json has the words that have one. E and o are long everywhere.
import { turned } from '../rightToLeft.ts';
import { spelledWords } from '../spelledWords.ts';
import lengths from './lengths.json' with { type: 'json' };

const LENGTHS: Readonly<Record<string, string>> = lengths;
const CONSONANTS: Record<string, string> = {
  ...{
    b: 'ب',
    ɓ: 'ٻ',
    c: 'ث',
    d: 'د',
    ɗ: 'ط',
    f: 'ف',
    g: 'غ',
    gw: 'ڠ',
    gy: 'ڠ',
    h: 'ه',
    j: 'ج',
    k: 'ك',
    kw: 'ڭ',
    ky: 'ڭ',
  },
  ...{
    ƙ: 'ق',
    ƙw: 'ڨ',
    ƙy: 'ڨ',
    l: 'ل',
    m: 'م',
    n: 'ن',
    r: 'ر',
    s: 'س',
    sh: 'ش',
    t: 'ت',
    ts: 'ڟ',
    w: 'و',
    y: 'ي',
    ƴ: 'ۑ',
  },
  ...{ z: 'ز', '’': 'ع' },
  // in words from other languages only
  ...{ p: 'ف', v: 'ف', q: 'ق', x: 'كْس', ch: 'ث' },
};
/** The mark on a consonant, and the letter behind it. */
const VOWELS: Record<string, string> = {
  ...{ a: 'َ', aa: 'َا', i: 'ِ', ii: 'ِي', u: 'ُ', uu: 'ُو', e: 'ىٰ', o: 'ُو', ai: 'َيْ', au: 'َوْ' },
};
const [NO_VOWEL, DOUBLED] = ['ْ', 'ّ'];
const LETTER = /(gw|gy|kw|ky|ƙw|ƙy)(?=[aeiou])|sh|ts|ch|aa|ii|uu|ai|au|[^aeiou]|[aeiou]/gu;

/** How words from English are said. */
const SAID: Record<string, string> = {
  ...{ symbolic: 'simbolik', neural: 'nuural', neuro: 'nuuro', minimax: 'minimaks', negamax: 'negamaks', code: 'kod' },
  ...{
    slide: 'silaid',
    chess: 'ces',
    ply: 'filaai',
    homography: 'homogaraafii',
    utility: 'yuutilitii',
    pixel: 'fiksel',
  },
  ...{ firam: 'firaam', thai: 'taai', sue: 'suu', shaw: 'sho' },
};

function inSigns(word: string): string {
  const latin = word
    .toLowerCase()
    .replaceAll("'", '’')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const sounds = (SAID[latin] ?? LENGTHS[latin] ?? latin).match(LETTER) ?? [];
  return sounds
    .map((sound, i) => {
      const [before, next] = [sounds[i - 1], sounds[i + 1]];
      if (sound in VOWELS) return (before === undefined || before in VOWELS ? 'ا' : '') + VOWELS[sound];
      if (!(sound in CONSONANTS)) throw new Error(`No Ajami letter for ${sound} in "${word}"`);
      if (sound === before) return ''; // the mark for two stands on the first one
      if (sound === next) return CONSONANTS[sound] + DOUBLED + (sounds[i + 2] in VOWELS ? '' : NO_VOWEL);
      return CONSONANTS[sound] + (next in VOWELS ? '' : NO_VOWEL);
    })
    .join('');
}

/** A letter with the mark for a break in the throat belongs to its word: na’ura. */
const spelled = spelledWords("(?:\\w[\\u0300-\\u036f]*|(?<=\\p{L})[’'](?=\\p{L}))+", inSigns, 'AI|schema');

/** "In" and "yes", which look like the letters of columns and players: they begin a sentence. */
const SHORT = /(?<=^|[.!?:>{] |[“{>]|\bBA )A(?= [\p{L}“])|(?<=^|“)I(?=,)/gu;

export const inAjami = (text: string): string =>
  turned(spelled(text.replace(SHORT, (word) => word.toLowerCase()))).normalize('NFC');
