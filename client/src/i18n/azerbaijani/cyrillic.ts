// Azerbaijani in the Cyrillic letters of 1958, which the country used until 1991 and Dagestan still uses. The two
// alphabets match letter for letter.
import { inRows, LetterTable } from '../letterTable.ts';
import { small, spelledFromLatin, withCapital } from './letters.ts';

const LETTERS = new LetterTable(
  'Azerbaijani',
  inRows(
    'a b c ç d e ə f g ğ h x ı i j k q l m n o ö p r s ş t u ü v y z',
    'а б ҹ ч д е ә ф ҝ ғ һ х ы и ж к г л м н о ө п р с ш т у ү в ј з',
  ),
);

/** An Azerbaijani text in Cyrillic letters. */
export const inCyrillic = spelledFromLatin((word) => withCapital(word, LETTERS.spell(small(word))));
