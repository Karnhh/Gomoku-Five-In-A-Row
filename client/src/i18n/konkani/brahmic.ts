// Konkani in the sister scripts of Devanagari: Kannada letters in Karnataka and Malayalam letters in Kerala. Unicode
// gives a letter the same place in each of the three blocks.
import type { Syllable } from '../devanagari/syllables.ts';
import { applied, type Rules } from '../rules.ts';
import { spoken, WORD } from './speech.ts';

/** The sign that takes the vowel away, and the nasal dot. */
const SILENT = '्';
const DOT = 'ं';
/** Letters of Devanagari in the block that begins so far behind it. */
const moved = (devanagari: string, by: number): string =>
  devanagari.replace(/[ऀ-ॿ]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) + by));

/** The letter of a vowel that begins its syllable. */
// prettier-ignore
const LETTER_OF_SIGN: Record<string, string> = {
  '': 'अ', 'ा': 'आ', 'ि': 'इ', 'ी': 'ई', 'ु': 'उ', 'ू': 'ऊ', 'ृ': 'ऋ', 'े': 'ए', 'ै': 'ऐ', 'ो': 'ओ', 'ौ': 'औ',
  'ॆ': 'ऎ', 'ॊ': 'ऒ',
};
/** Both scripts have a short e and o, and end words in short vowels: "ಖೆಳ್ತಾ", "ಬರೆಂ". */
const SHORT: Record<string, string> = { 'े': 'ॆ', 'ो': 'ॊ' };
const SHORT_AT_END: Record<string, string> = { ...SHORT, 'ी': 'ि', 'ू': 'ु' };

/** Does a consonant end this syllable? */
const isClosed = ({ nasal }: Syllable, next: Syllable, after?: Syllable): boolean =>
  nasal || (next.vowel === null && after !== undefined) || next.consonants.includes(SILENT);

/** What becomes of the long vowels of a syllable. */
function shortened(syllable: Syllable, next?: Syllable, after?: Syllable): Record<string, string> {
  if (!next) return SHORT_AT_END;
  return isClosed(syllable, next, after) ? SHORT : {};
}

/** The English vowels of "camera" and "bot", which these scripts write in their own way. */
type Foreign = ReadonlyMap<string, readonly [sign: string, letter: string]>;

/** A script whose letters stand in the order of Devanagari, so far behind them. */
class SisterScript {
  private readonly distance: number;
  private readonly foreign: Foreign;
  private readonly finish: (written: string) => string;

  constructor(distance: number, foreign: Foreign, finish = (written: string) => written) {
    this.distance = distance;
    this.foreign = foreign;
    this.finish = finish;
  }

  /** Every word as it is spoken, in Devanagari with the marks of the other script, then moved to its block. */
  write(text: string): string {
    return text.replace(WORD, (word) => {
      const written = spoken(word).map((syllable, i, all) => this.syllable(syllable, all[i + 1], all[i + 2]));
      return moved(this.finish(written.join('')), this.distance);
    });
  }

  /** One syllable, by the ones behind it. */
  private syllable(syllable: Syllable, next?: Syllable, after?: Syllable): string {
    const consonants = syllable.consonants.replaceAll('ऱ', 'र');
    const heard = syllable.vowel;
    if (heard === null) return consonants + SILENT;
    const vowel = shortened(syllable, next, after)[heard] ?? heard;
    const [sign, letter] = this.foreign.get(heard) ?? [vowel, LETTER_OF_SIGN[vowel]];
    return consonants + (consonants ? sign : letter) + (syllable.nasal ? DOT : '');
  }
}

const KANNADA: Foreign = new Map([
  ['ॅ', ['्या', 'आ्य']],
  ['ॉ', ['ा', 'आ']],
]);
const MALAYALAM: Foreign = new Map([
  ['ॅ', ['्या', 'आ']],
  ['ॉ', ['ो', 'ओ']],
]);

/** Before a stop, the dot of Malayalam is the nasal of the same place in the mouth: കൊങ്കണി. */
const NASALS: Rules = [
  [/ं(?=[कखगघ])/g, `ङ${SILENT}`],
  [/ं(?=[चछजझ])/g, `ञ${SILENT}`],
  [/ं(?=[टठडढ])/g, `ण${SILENT}`],
  [/ं(?=[तथदध])/g, `न${SILENT}`],
  [/ं(?=[पफबभ])/g, `म${SILENT}`],
];
/** Consonants without a vowel have a shape of their own, unless they join the next one. */
const CHILLU: Rules = [
  [/म्(?!\p{L})/gu, DOT],
  [/ण्(?![टठडढणयमव])/g, 'ൺ'],
  [/न्(?![तथदधनमयवह])/g, 'ൻ'],
  [/र्(?![यरव])/g, 'ർ'],
  [/ल्(?![लयवह])/g, 'ൽ'],
  [/ळ्(?![ळयव])/g, 'ൾ'],
];

const joinedNasals = (written: string): string => applied(CHILLU, applied(NASALS, written));

const KANNADA_SCRIPT = new SisterScript(0x380, KANNADA);
/** A Konkani text in Kannada letters. */
export const inKannada = (text: string): string => KANNADA_SCRIPT.write(text);

const MALAYALAM_SCRIPT = new SisterScript(0x400, MALAYALAM, joinedNasals);
/** A Konkani text in Malayalam letters. */
export const inMalayalam = (text: string): string => MALAYALAM_SCRIPT.write(text);
