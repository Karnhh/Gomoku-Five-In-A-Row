// The marks of a sentence in the scripts of the Philippines.
import { pointedWith } from '../pointed.ts';

/** The one stroke for a pause and the two at the end of a sentence are the only marks they have. */
const pointed = pointedWith({ ',': '᜵', ';': '᜵', '.': '᜶' });

/** "pag-isip" is one word: the letter of the second vowel stands by itself. */
const joined = (text: string): string => text.replace(/(?<=\p{Script=Tagalog})-(?=\p{Script=Tagalog})/gu, '');

/** A text whose words are spelled already, with the marks of the script. */
export const withMarks = (text: string): string => pointed(joined(text));
