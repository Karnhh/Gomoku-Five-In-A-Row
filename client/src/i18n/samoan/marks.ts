// Samoan without its marks, as newspapers and most letters have it: "taʻaloga" becomes "taaloga", "Sāmoa" "Samoa".

/** The macron of a long vowel, apart from its letter, and the glottal stop. */
const MARKS = /[\u0304ʻ]/g;

/** A Samoan text without them. */
export const withoutMarks = (text: string): string => text.normalize('NFD').replace(MARKS, '').normalize('NFC');
