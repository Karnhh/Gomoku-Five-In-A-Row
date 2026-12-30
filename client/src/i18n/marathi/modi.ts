// Marathi in Modi, in which its letters, accounts and court papers were written from the 17th century to the 1950s.
import { inModi as lettersInModi } from '../devanagari/modi.ts';

const ZERO = '०'.charCodeAt(0);

export const inModi = (text: string): string =>
  lettersInModi(text.normalize('NFC')).replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - ZERO));
