// Tumbuka in its older spelling, still that of newspapers and of many who learned to write at school: "banthu" and
// "chaka", where the official one has "ŵanthu" and "caka".
import { FORMULAS, MARKS } from '../markup.ts';

/** The letters that changed. */
const LETTERS: Record<string, string> = { ŵ: 'b', Ŵ: 'B', c: 'ch', C: 'Ch' };

/** What stays as it is, the marks of a message and formulas, or a word. */
const PART = new RegExp(`(${MARKS.source}|${FORMULAS.source})|[\\p{L}'’]+`, 'gu');
/** Names of scripts, in the names of the languages. */
const NAMES = ['Kufic', 'Civilité'];

/** A Tumbuka text in the older spelling. A word that the English text has too is a name or a term, such as "Mac" or "symbolic", and stays. */
export function inOldSpelling(text: string, english = ''): string {
  const names = new Set([...NAMES, ...(english.match(/\p{L}+/gu) ?? [])]);
  return text.replace(PART, (part: string, mark?: string) =>
    mark || names.has(part) ? part : part.replace(/[ŵŴ]|[cC](?!h)/g, (letter) => LETTERS[letter]),
  );
}
