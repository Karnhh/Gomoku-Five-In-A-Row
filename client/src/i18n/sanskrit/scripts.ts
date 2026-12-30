// Sanskrit in six other scripts of India and Sri Lanka. It never had one of its own: people wrote it in the letters of
// the place, from the stones of the first kings in Brahmi to the palm leaves of the south in Grantha. All of them have
// the letters of Devanagari and join them in the same way, so the texts are written letter by letter.
import { inOrder, LetterTable } from '../letterTable.ts';
import { digitsFrom } from '../signs.ts';

/** Letters and signs of Devanagari that follow each other. */
const TEXT = /[\u0901-\u094d]+/gu;
const CONSONANTS = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह';

/** The consonants of Brahmi, Siddham and Nandinagari follow each other as those of Devanagari do, without any gap. */
const consonants = (first: number): [string, string][] => inOrder(CONSONANTS, first);
/** These have no sign for a vowel that was lost at the start of a word. */
const WITHOUT_AVAGRAHA: [string, string] = ['ऽ', ''];

const BRAHMI = new LetterTable('Brahmi', [
  ...inOrder('ंः', 0x11001),
  ...inOrder('अआइईउऊऋ', 0x11005),
  ...inOrder('एऐओऔ', 0x1100f),
  ...consonants(0x11013),
  ...inOrder('ा', 0x11038),
  ...inOrder('िीुूृ', 0x1103a),
  ...inOrder('ेैोौ्', 0x11042),
  WITHOUT_AVAGRAHA,
]);
const SIDDHAM = new LetterTable('Siddham', [
  ...inOrder('अआइईउऊऋ', 0x11580),
  ...inOrder('एऐओऔ', 0x1158a),
  ...consonants(0x1158e),
  ...inOrder('ािीुूृ', 0x115af),
  ...inOrder('ेैोौ', 0x115b8),
  ...inOrder('ंः्', 0x115bd),
  WITHOUT_AVAGRAHA,
]);
const SHARADA = new LetterTable('Sharada', [
  ...inOrder('ंः', 0x11181),
  ...inOrder('अआइईउऊऋ', 0x11183),
  ...inOrder('एऐओऔ', 0x1118d),
  ...inOrder('कखगघङचछजझञटठडढणतथदधनपफबभमयरल', 0x11191),
  ...inOrder('वशषसहािीुूृ', 0x111ae),
  ...inOrder('ेैोौ्ऽ', 0x111bc),
]);
const NANDINAGARI = new LetterTable('Nandinagari', [
  ...inOrder('अआइईउऊऋ', 0x119a0),
  ...inOrder('एऐओऔ', 0x119aa),
  ...consonants(0x119ae),
  ...inOrder('ािीुूृ', 0x119d1),
  ...inOrder('ेैोौंः्ऽ', 0x119da),
]);
const GRANTHA = new LetterTable('Grantha', [
  ...inOrder('ंः', 0x11302),
  ...inOrder('अआइईउऊऋ', 0x11305),
  ...inOrder('एऐ', 0x1130f),
  ...inOrder('ओऔ', 0x11313),
  ...inOrder('कखगघङचछजझञटठडढणतथदधन', 0x11315),
  ...inOrder('पफबभमयर', 0x1132a),
  ...inOrder('ल', 0x11332),
  ...inOrder('वशषसह', 0x11335),
  ...inOrder('ऽािीुूृ', 0x1133d),
  ...inOrder('ेै', 0x11347),
  ...inOrder('ोौ्', 0x1134b),
]);
/** Sinhala has a short and a long e and o. Sanskrit, whose e and o are always long, is printed with the plain ones. */
const SINHALA = new LetterTable('Sinhala', [
  ...inOrder('ंः', 0x0d82),
  ...inOrder('अआ', 0x0d85),
  ...inOrder('इईउऊऋ', 0x0d89),
  ...inOrder('ए', 0x0d91),
  ...inOrder('ऐओ', 0x0d93),
  ...inOrder('औ', 0x0d96),
  ...inOrder('कखगघङ', 0x0d9a),
  ...inOrder('चछजझञ', 0x0da0),
  ...inOrder('टठडढण', 0x0da7),
  ...inOrder('तथदधन', 0x0dad),
  ...inOrder('पफबभम', 0x0db4),
  ...inOrder('यर', 0x0dba),
  ...inOrder('ल', 0x0dbd),
  ...inOrder('वशषसह', 0x0dc0),
  ...inOrder('्', 0x0dca),
  ...inOrder('ा', 0x0dcf),
  ...inOrder('िीु', 0x0dd2),
  ...inOrder('ू', 0x0dd6),
  ...inOrder('ृे', 0x0dd8),
  ...inOrder('ै', 0x0ddb),
  ...inOrder('ो', 0x0ddc),
  ...inOrder('ौ', 0x0dde),
  ['ऽ', '’'],
]);
/** Unseen: joins two consonants, or keeps them apart. */
const JOINER = '\u200d';
const SEPARATE = '\u200c';
/** Two consonants are joined where print joins them; elsewhere the first one keeps its mark. */
const joined = (sinhala: string): string =>
  sinhala
    .replaceAll('ජ්ඤ', 'ඥ')
    .replace(/්(?=[රය])/g, `්${JOINER}`)
    .replace(/ර්(?=[ක-හ])/g, `ර්${JOINER}`)
    .replace(/(?:ක්(?=ෂ)|ද්(?=[ධව])|ත්(?=[ථව])|න්(?=[ථදධව]))/g, `$&${JOINER}`);

/**
 * No more than two letters of Grantha stand below each other: of three, the first keeps its mark and stands alone. A y
 * and an r go beside the others.
 */
const stackedByTwo = (grantha: string): string =>
  grantha.replace(/(\p{Lo}\u{1134d})(?=\p{Lo}\u{1134d}(?![\u{1132f}\u{11330}])\p{Lo})/gu, `$1${SEPARATE}`);

const digits = digitsFrom('०');

/** Writes a text letter by letter, with its numbers in 0–9 and its full stop in the way of the script. */
const writer =
  (script: LetterTable, fullStop: string) =>
  (text: string): string =>
    digits(text)
      .replace(TEXT, (word) => script.spell(word))
      .replaceAll('।', fullStop);

// Each of these spells a Sanskrit text in the script of its name.
export const inBrahmi = writer(BRAHMI, '\u{11047}');
export const inSiddham = writer(SIDDHAM, '\u{115c2}');
export const inSharada = writer(SHARADA, '\u{111c5}');
export const inNandinagari = writer(NANDINAGARI, '।');

const inPlainGrantha = writer(GRANTHA, '।');
/** The same in Grantha. */
export const inGrantha = (text: string): string => stackedByTwo(inPlainGrantha(text));
const inPlainSinhala = writer(SINHALA, '.');
/** The same in Sinhala letters. */
export const inSinhala = (text: string): string => joined(inPlainSinhala(text));
