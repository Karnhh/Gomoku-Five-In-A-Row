// The words of a Greek text and its marks, for the scripts it is spelled in besides its own.

/**
 * A letter alone is a word only if it is one of these; others are names of values, such as α. A "δ" behind a value is
 * short for the seconds, and "κ.ά." is "and others".
 */
const WORD = /(?<!\p{L})(?:[Ͱ-Ͽ]{2,}|[οόηήωώΟΌΗΉΩ]|(?<=\} )δ|κ(?=\.ά)|(?<=κ\.)ά)(?!\p{L})/gu;

/** The Greek question mark looks like a semicolon, and the raised dot behind a word is the Greek semicolon. */
export const spelledGreek = (text: string, spell: (word: string) => string): string =>
  text
    .normalize('NFC')
    .replace(WORD, spell)
    .replaceAll(';', '?')
    .replace(/(?<=\S)·(?=\s)/gu, ';');
