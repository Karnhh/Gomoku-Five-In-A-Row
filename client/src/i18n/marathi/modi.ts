// Marathi in Modi, in which its letters, accounts and court papers were written from the 17th century to the 1950s.
import { inModi as lettersInModi } from '../devanagari/modi.ts';
import { digitsFrom } from '../signs.ts';

const digits = digitsFrom('०');

/** A Marathi text in Modi, with its numbers in 0–9. */
export const inModi = (text: string): string => digits(lettersInModi(text.normalize('NFC')));
