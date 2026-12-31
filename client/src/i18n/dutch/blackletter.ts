// Dutch as it was printed until the 18th century: in blackletter, with a long s inside and at the start of words.
import { FORMULAS, MARKS, changedAround } from '../markup.ts';

/** What stays as it is: the marks of a message, formulas and names. */
const KEPT = new RegExp(
  `${MARKS.source}|${FORMULAS.source}|TypeScript|flash-lite|Desk View|Fontsource|quiescence search`,
  'gu',
);

/** Before these letters it ends a part of a word: "basis-vormen". */
const LONG = /s(?=[^\P{L}bdfghrvwz])/gu;

/** A Dutch text with every long s. */
export const withLongS = (text: string): string => changedAround(KEPT, text, (part) => part.replace(LONG, 'ſ'));
