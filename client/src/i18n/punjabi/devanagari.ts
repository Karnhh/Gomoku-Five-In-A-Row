// Punjabi in Devanagari, letter by letter: Unicode gives a letter the same place in both blocks. Gurmukhi doubles a
// consonant with a sign before it, Devanagari writes it twice, the first time without its breath: "ਅੱਖਰ" is अक्खर.
import { GURMUKHI_WORD } from './words.ts';

/** How far the block of Gurmukhi stands behind that of Devanagari. */
const BLOCK = 0x100;
/** Letters of Gurmukhi by those in the same place of Devanagari. */
const moved = (gurmukhi: string): string =>
  gurmukhi.replace(/[\u0a01-\u0a4d]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - BLOCK));
/** Breathed consonants without their breath. */
// prettier-ignore
const UNBREATHED: Record<string, string> = {
  ਖ: 'ਕ', ਘ: 'ਗ', ਛ: 'ਚ', ਝ: 'ਜ', ਠ: 'ਟ', ਢ: 'ਡ', ਥ: 'ਤ', ਧ: 'ਦ', ਫ: 'ਪ', ਭ: 'ਬ',
};
/** The consonant behind the sign, twice. */
const doubled = (_: string, letter: string, dot = ''): string =>
  `${(!dot && UNBREATHED[letter]) || letter + dot}੍${letter}${dot}`;

/** A Punjabi text in Devanagari. */
export const inDevanagari = (text: string): string =>
  text
    .normalize('NFD')
    .replace(GURMUKHI_WORD, (word) =>
      moved(
        word
          .replace(/ੱ(.)(਼)?/gu, doubled)
          // letters that have a dot in Gurmukhi and are letters of their own in Devanagari
          .replaceAll('ਸ਼'.normalize('NFD'), '\u0a36')
          .replaceAll('ਲ਼'.normalize('NFD'), '\u0a33')
          // the r of the roof of the mouth has a letter of its own in Gurmukhi, and one kind of nasal dot is enough
          .replaceAll('ੜ', 'ਡ਼')
          .replaceAll('ੰ', 'ਂ'),
      ),
    )
    .normalize('NFC');
