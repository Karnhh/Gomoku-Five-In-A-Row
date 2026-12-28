// Azerbaijani in the Cyrillic letters of 1958, which the country used until 1991 and Dagestan still uses. The two
// alphabets match letter for letter.
import { LetterTable } from '../letterTable.ts';
import { small, spelledFromLatin, withCapital } from './letters.ts';

const LATIN = 'abcçdeəfgğhxıijkqlmnoöprsştuüvyz';
const CYRILLIC = [...'абҹчдеәфҝғһхыижкглмноөпрсштуүвјз'];
const LETTERS = new LetterTable(
  'Azerbaijani',
  [...LATIN].map((letter, i): [string, string] => [letter, CYRILLIC[i]]),
);

export const inCyrillic = spelledFromLatin((word) => withCapital(word, LETTERS.spell(small(word))));
