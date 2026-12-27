// Konkani in the sister scripts of Devanagari: Kannada letters in Karnataka, Malayalam letters in Kerala, and Modi,
// the running hand of the old offices. Unicode gives a letter the same place in each of the first three blocks.
import { spoken, type Syllable } from './syllables.ts';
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

function vowelOf({ vowel, nasal }: Syllable, next?: Syllable, after?: Syllable): string {
  if (!next) return SHORT_AT_END[vowel!] ?? vowel!;
  const isClosed = nasal || (next.vowel === null && after) || next.consonants.includes(SILENT);
  return (isClosed && SHORT[vowel!]) || vowel!;
}

/** The English vowels of "camera" and "bot", which these scripts write in their own way. */
type Foreign = Readonly<Record<'ॅ' | 'ॉ', readonly [sign: string, letter: string]>>;

/** A word as it is spoken, in Devanagari with the marks of the other script, then moved to its block. */
function inBlock(word: string, by: number, foreign: Foreign, finish: (written: string) => string): string {
  const syllables = spoken(word);
  const written = syllables
    .map((syllable, i) => {
      const consonants = syllable.consonants.replaceAll('ऱ', 'र');
      if (syllable.vowel === null) return consonants + SILENT;
      const own = foreign[syllable.vowel as keyof Foreign];
      const vowel = vowelOf(syllable, syllables[i + 1], syllables[i + 2]);
      const letters = own ? own[consonants ? 0 : 1] : consonants ? vowel : LETTER_OF_SIGN[vowel];
      return consonants + letters + (syllable.nasal ? DOT : '');
    })
    .join('');
  return moved(finish(written), by);
}

const KANNADA: Foreign = { 'ॅ': ['्या', 'आ्य'], 'ॉ': ['ा', 'आ'] };
const MALAYALAM: Foreign = { 'ॅ': ['्या', 'आ'], 'ॉ': ['ो', 'ओ'] };

/** Before a stop, the dot of Malayalam is the nasal of the same place in the mouth: കൊങ്കണി. */
const NASALS: readonly (readonly [stops: string, nasal: string])[] = [
  ...([
    ['कखगघ', 'ङ'],
    ['चछजझ', 'ञ'],
    ['टठडढ', 'ण'],
    ['तथदध', 'न'],
    ['पफबभ', 'म'],
  ] as const),
];
/** Consonants without a vowel have a shape of their own, unless they join the next one. */
const CHILLU: readonly (readonly [RegExp, string])[] = [
  [/म्(?!\p{L})/gu, DOT],
  [/ण्(?![टठडढणयमव])/g, 'ൺ'],
  [/न्(?![तथदधनमयवह])/g, 'ൻ'],
  [/र्(?![यरव])/g, 'ർ'],
  [/ल्(?![लयवह])/g, 'ൽ'],
  [/ळ्(?![ळयव])/g, 'ൾ'],
];

const joinedNasals = (written: string): string =>
  CHILLU.reduce(
    (text, [silent, sign]) => text.replace(silent, sign),
    NASALS.reduce((text, [stops, nasal]) => text.replace(new RegExp(`ं(?=[${stops}])`, 'g'), nasal + SILENT), written),
  );

export const inKannada = (text: string): string =>
  text.replace(WORD, (word) => inBlock(word, 0x380, KANNADA, (written) => written));

export const inMalayalam = (text: string): string =>
  text.replace(WORD, (word) => inBlock(word, 0x400, MALAYALAM, joinedNasals));

/** Modi has its letters in the order of Devanagari, and one sign each for both kinds of i and of u. */
const MODI = new Map([
  ...[...'अआइईउऊऋ'].map((letter, i) => [letter, 0x11600 + [0, 1, 3, 3, 4, 4, 6][i]] as const),
  ...[...'एऐओऔ'].map((letter, i) => [letter, 0x1160a + i] as const),
  ...[...'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ'].map((letter, i) => [letter, 0x1160e + i] as const),
  ...[...'ािीुूृ'].map((sign, i) => [sign, 0x11630 + [0, 2, 2, 3, 3, 5][i]] as const),
  ...[...'ेैोौं'].map((sign, i) => [sign, 0x11639 + i] as const),
  ...([
    ['ऱ', 0x11628],
    ['्', 0x1163f],
    ['ॅ', 0x11640],
    ['ँ', 0x1163d],
  ] as const),
]);
const modiLetter = (letter: string): string => {
  const at = MODI.get(letter);
  if (at === undefined) throw new Error(`No Modi letter for ${letter}`);
  return String.fromCodePoint(at);
};

/** Modi is written as Devanagari is, letter by letter. */
export const inModi = (text: string): string =>
  text.replace(WORD, (word) => [...word.replaceAll('ॉ', 'ाॅ').replaceAll('ऑ', 'आॅ')].map(modiLetter).join(''));
