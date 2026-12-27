// Punjabi in Latin letters, as people type it who do not use a Punjabi keyboard. There is no official spelling.
import { PopularLatin } from '../devanagari/popularLatin.ts';
import { inDevanagari } from './devanagari.ts';
import words from './latin.json' with { type: 'json' };

/** Where the letters say something else than the ear hears, in Devanagari. */
const HEARD: readonly (readonly [RegExp, string])[] = [
  // an h colors the vowels around it: "ਪਹਿਲਾ" is pehla, "ਕਿਹੜਾ" kehra
  [/(?<=[क-ह]़?)हिं/g, 'ेह्न्'],
  [/(?<=[क-ह]़?)हि/g, 'ेह्'],
  [/िह(?=[क-ह]|[ा-ौ])/g, 'ेह'],
  [/ल्ह/g, 'ल'], // "ਖੋਲ੍ਹੋ" kholo
  [/(?<=[क-ह]़?[ा-ौ]?|आ)इआ/g, 'या'], // "ਹੋਇਆ" hoya
  [/ूं(?![ऀ-ॿ])/g, 'ू'], // "ਤੁਹਾਨੂੰ" tuhaanu
  // a double letter is single before another consonant: "ਰੱਖਦਾ" rakhda, but "ਰੱਖਣ" rakkhan
  [/([क-ह])्((?:\1|[खघछझठढथधफभ])़?)(?=[क-ह]़?[ा-ौ])/g, '$2'],
];
const heard = (devanagari: string): string =>
  HEARD.reduce((text, [letters, instead]) => text.replace(letters, instead), devanagari.normalize('NFD'));

const speller = new PopularLatin({
  words: Object.fromEntries(Object.entries(words).map(([word, latin]) => [heard(inDevanagari(word)), latin])),
});

export const inLatin = (text: string, english = ''): string => speller.spell(heard(inDevanagari(text)), english);
