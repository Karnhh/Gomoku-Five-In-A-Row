// Dutch as it was printed until the 18th century: in blackletter, with a long s inside and at the start of words.
import { FORMULAS, MARKS } from '../markup.ts';

/** What stays as it is: the marks of a message, formulas and names. */
const KEPT = new RegExp(
  `${MARKS.source}|${FORMULAS.source}|TypeScript|flash-lite|Desk View|Fontsource|quiescence search`,
  'gu',
);

/** Before these letters it ends a part of a word: "basis-vormen". */
const LONG = /s(?=[^\P{L}bdfghrvwz])/gu;

export function withLongS(text: string): string {
  let out = '';
  let at = 0;
  const longer = (part: string) => part.replace(LONG, 'ſ');
  for (const kept of text.matchAll(KEPT)) {
    out += longer(text.slice(at, kept.index)) + kept[0];
    at = kept.index + kept[0].length;
  }
  return out + longer(text.slice(at));
}
