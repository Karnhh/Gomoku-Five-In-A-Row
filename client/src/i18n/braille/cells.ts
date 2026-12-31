// What the braille of English and of Thai have in common. Names, formulas and what is typed on a keyboard stay in print,
// as in the other scripts of the site: braille is shown here for those who see it and want to learn it.
import { changedAround, FORMULAS, MARKS } from '../markup.ts';
import { NAMES } from '../properNames.ts';
import { cells } from './numbers.ts';

/** Rows of a sign and its dots: "ก 1245". */
export const inCells = (rows: string): Map<string, string> =>
  new Map(
    rows
      .trim()
      .split(/\s*,\s*/)
      .map((row): [string, string] => {
        const [sign, dots] = row.split(' ');
        return [sign, cells(dots)];
      }),
  );

/** What stays in print. */
const KEPT = new RegExp(
  `${MARKS.source}|${FORMULAS.source}|(?<![\\p{L}\\d])(?:${NAMES}|Enter|Space|Control|px|ms)(?![\\p{L}\\d])`,
  'gu',
);

/** Changes the words of a text into cells and leaves what stays in print. */
export const brailled =
  (inBraille: (words: string) => string) =>
  (text: string): string =>
    changedAround(KEPT, text, inBraille);
