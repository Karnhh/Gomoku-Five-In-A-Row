// Basque in the signs of the Hand of Irulegi, the bronze hand of the 1st century BC whose first word, "sorioneku",
// is close to zorioneko, "of good fortune". Its script wrote the languages of the northeast of Iberia. It is not in
// Unicode: the texts keep the sounds in full-width letters and the font in irulegi-font/ shows them as signs.
//
// A sign is a vowel, a consonant such as n, or a whole syllable such as ba, for b, d, g, t and k never stand alone.
import { FORMULAS, MARKS } from '../markup.ts';
import { ABBREVIATIONS, NAMES } from '../properNames.ts';

/** Names with their endings ("Googlek"), abbreviations, units, and single letters for a place or a number. */
const KEPT = [
  MARKS.source,
  FORMULAS.source,
  `(?<![\\p{L}\\d])(?:${NAMES})(?:-?\\p{Ll}*)`,
  `(?<![\\p{L}\\d])(?:AA|${ABBREVIATIONS})\\p{Ll}*`,
  '(?<![\\p{L}\\d}])(?:min|ms|px|[A-C](?:k|-ren)?|[bmkswf])(?![\\p{L}’])',
].join('|');
const TOKENS = new RegExp(`(${KEPT})|[\\p{Script=Latin}]+(?:-\\p{Script=Latin}+)*`, 'gu');

/** The signs stand for older sounds than those of today: the script had no p, f, h or v, and no sound of x or tx. */
const OLDER: readonly (readonly [RegExp, string])[] = [
  [/-/g, ''],
  [/minimax/g, 'minimaks'],
  [/th/g, 't'],
  [/ph/g, 'b'],
  [/ñ/g, 'in'],
  [/ç/g, 's'],
  [/ll/g, 'il'],
  [/qu/g, 'k'],
  [/[cq]/g, 'k'],
  [/[pfvw]/g, 'b'],
  [/h/g, ''],
  // two kinds of s, as on the hand: z is s; s, x and tx are S, the sign that scholars write ś
  [/t?s|t?x/g, 'S'],
  [/t?z/g, 's'],
  [/[jy]/g, 'i'],
  // a rolled r is R, the sign ŕ of the hand, also at the end of a syllable
  [/rr|r(?![aeiou])/g, 'R'],
];
const STOP = /[bdgtk]/;
const VOWEL = /[aeiou]/;

/**
 * Gives a stop without a vowel the one behind it, "blokeatu" bo-lo-ke-a-tu, or else the one before it. The ending of
 * "{color}k" follows a word in -a.
 */
function inSyllables(sounds: string): string {
  let written = '';
  [...sounds].forEach((sound, i) => {
    written += sound;
    const next = sounds[i + 1] ?? '';
    if (!STOP.test(sound) || VOWEL.test(next)) return;
    const [behind] = /^[lrR]([aeiou])/.exec(sounds.slice(i + 1))?.slice(1) ?? [];
    const before = [...sounds.slice(0, i)].reverse().find((letter) => VOWEL.test(letter));
    written += behind ?? before ?? 'a';
  });
  return written;
}

const FULL_WIDTH = 0xfee0;
const wide = (letters: string): string =>
  letters.replace(/[a-zA-Z]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) + FULL_WIDTH));

const wordOf = (word: string): string =>
  wide(
    inSyllables(
      OLDER.reduce(
        (sounds, [now, then]) => sounds.replace(now, then),
        word
          .toLowerCase()
          .normalize('NFD')
          .replace(/n\u0303/g, 'ñ')
          .replace(/[\u0300-\u036f]/g, ''),
      ),
    ),
  );

export const inIrulegi = (text: string): string =>
  text.replace(TOKENS, (word, kept?: string) => (kept === undefined ? wordOf(word) : kept));
