// For scripts that have marks of their own for the end of a sentence and the pauses in it.
import { FORMULAS, MARKS } from './markup.ts';

/** The dot at the end of a sentence, not the one behind the number of a heading. */
export const FULL_STOP = /(?<!^\d+)\.(?=\s|$)/g;

/**
 * Turns the marks of a sentence into those of another script. Marks of a message, formulas and the full stop behind the
 * number of a heading stay.
 */
export function pointedWith(signs: Readonly<Record<string, string>>): (text: string) => string {
  const marks = Object.keys(signs).join('');
  const kept = `${MARKS.source}|${FORMULAS.source}`;
  const pattern = new RegExp(`(${kept})|(?<!^\\d+)[${marks}](?=[\\s<”)}]|$)`, 'gu');
  return (text) => text.replace(pattern, (mark, stays?: string) => stays ?? signs[mark]);
}
