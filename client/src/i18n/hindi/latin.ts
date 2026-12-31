// Hindi in Latin letters, as people type it in messages and as film posters and advertisements print it.
import { MEETINGS, PopularLatin } from '../devanagari/popularLatin.ts';
import type { Rules } from '../rules.ts';
import words from './latin.json' with { type: 'json' };

/** What happens where sounds meet. */
const HABITS: Rules = [
  ...MEETINGS,
  [/(?<!a)ah(?=[bcdfgjklmnprstvz])/g, 'eh'], // पहले pehle, रहता rehta
  [/(?<=[^aeiou])([yr])(?![a-z])/g, '$1a'],
  [/ie(?![a-z])/g, 'iye'], // लिए liye
];
const speller = new PopularLatin({ words, dotted: { क: 'k', ग: 'g', ड: 'd', ढ: 'dh' }, meetings: HABITS });

/** A Hindi text in Latin letters, with capitals where the English one has them. */
export const inLatin = (text: string, english = ''): string => speller.spell(text, english);
