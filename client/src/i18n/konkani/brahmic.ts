// Konkani in the sister scripts of Devanagari: Kannada letters in Karnataka, Malayalam letters in Kerala, and Modi,
// the running hand of the old offices. Unicode gives a letter the same place in each of the first three blocks.
import type { Syllable } from '../devanagari/syllables.ts';
import { spoken } from './speech.ts';
import { inOrder, LetterTable } from '../letterTable.ts';
import { applied, type Rules } from '../rules.ts';
import { WORD } from './romi.ts';

const SILENT = '्';
const DOT = 'ं';
const moved = (devanagari: string, by: number): string =>
  devanagari.replace(/[ऀ-ॿ]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) + by));

const LETTER_OF_SIGN: Record<string, string> = {
  ...{ '': 'अ', 'ा': 'आ', 'ि': 'इ', 'ी': 'ई', 'ु': 'उ', 'ू': 'ऊ', 'ृ': 'ऋ', 'े': 'ए', 'ै': 'ऐ', 'ो': 'ओ', 'ौ': 'औ' },
  ...{ 'ॆ': 'ऎ', 'ॊ': 'ऒ' },
};
/** Both scripts have a short e and o, and end words in short vowels: "ಖೆಳ್ತಾ", "ಬರೆಂ". */
const SHORT: Record<string, string> = { 'े': 'ॆ', 'ो': 'ॊ' };
const SHORT_AT_END: Record<string, string> = { ...SHORT, 'ी': 'ि', 'ू': 'ु' };

const isClosed = ({ nasal }: Syllable, next: Syllable, after?: Syllable): boolean =>
  nasal || (next.vowel === null && !!after) || next.consonants.includes(SILENT);

/** What becomes of the long vowels of a syllable. */
function shortened(syllable: Syllable, next?: Syllable, after?: Syllable): Record<string, string> {
  if (!next) return SHORT_AT_END;
  return isClosed(syllable, next, after) ? SHORT : {};
}

/** The English vowels of "camera" and "bot", which these scripts write in their own way. */
type Foreign = ReadonlyMap<string, readonly [sign: string, letter: string]>;

/** A script whose letters stand in the order of Devanagari, so far behind them. */
class SisterScript {
  readonly #distance: number;
  readonly #foreign: Foreign;
  readonly #finish: (written: string) => string;

  constructor(distance: number, foreign: Foreign, finish = (written: string) => written) {
    this.#distance = distance;
    this.#foreign = foreign;
    this.#finish = finish;
  }

  /** Every word as it is spoken, in Devanagari with the marks of the other script, then moved to its block. */
  write(text: string): string {
    return text.replace(WORD, (word) => {
      const written = spoken(word).map((syllable, i, all) => this.#syllable(syllable, all[i + 1], all[i + 2]));
      return moved(this.#finish(written.join('')), this.#distance);
    });
  }

  #syllable(syllable: Syllable, next?: Syllable, after?: Syllable): string {
    const consonants = syllable.consonants.replaceAll('ऱ', 'र');
    const heard = syllable.vowel;
    if (heard === null) return consonants + SILENT;
    const vowel = shortened(syllable, next, after)[heard] ?? heard;
    const [sign, letter] = this.#foreign.get(heard) ?? [vowel, LETTER_OF_SIGN[vowel]];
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
export const inKannada = (text: string): string => KANNADA_SCRIPT.write(text);

const MALAYALAM_SCRIPT = new SisterScript(0x400, MALAYALAM, joinedNasals);
export const inMalayalam = (text: string): string => MALAYALAM_SCRIPT.write(text);

/** Modi has its letters in the order of Devanagari, and one sign each for both kinds of i and of u. */
const MODI = new LetterTable(
  'Modi',
  [
    ...inOrder('अआ', 0x11600),
    ...inOrder('ई', 0x11603),
    ...inOrder('उ', 0x11604),
    ...inOrder('ऋ', 0x11606),
    ...inOrder('एऐओऔ', 0x1160a),
    ...inOrder('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ', 0x1160e),
    ...inOrder('ा', 0x11630),
    ...inOrder('िु', 0x11632),
    ...inOrder('ृ', 0x11635),
    ...inOrder('ेैोौं', 0x11639),
    ['ऱ', '\u{11628}'],
    ['्', '\u{1163f}'],
    ['ॅ', '\u{11640}'],
    ['ँ', '\u{1163d}'],
  ],
  { इ: 'ई', ऊ: 'उ', 'ी': 'ि', 'ू': 'ु' },
);

/** Modi is written as Devanagari is, letter by letter. */
export const inModi = (text: string): string =>
  text.replace(WORD, (word) => MODI.spell(word.replaceAll('ॉ', 'ाॅ').replaceAll('ऑ', 'आॅ')));
