// Bhojpuri in Latin letters, as it is typed in messages and was printed for schools in Mauritius.
import { PopularLatin } from '../devanagari/popularLatin.ts';
import words from './latin.json' with { type: 'json' };

const speller = new PopularLatin({ words, sounds: { व: 'w' } });

/** A Bhojpuri text in Latin letters, with capitals where the English one has them. */
export const inLatin = (text: string, english = ''): string => speller.spell(text, english);
