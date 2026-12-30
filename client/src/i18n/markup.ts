// What in a text is not words: the marks format.ts reads, and formulas. For the scripts that write a text in
// other signs, and for the tests that look at its words.

/** Marks of a message, which stay in any script: values, choices and bold words. */
export const MARKS = /\{\w+, (?:plural|select),|(?:=\d+|zero|one|two|few|many|other|yes|no) \{|\{\w+\}|<\/?b>|[{}#]/;

/** Small digits and letters above and below the line. */
const SMALL = '⁰¹²³⁴-⁹₀-₉ᵐₙ';

/** Formulas, coordinates, names of files, and characters to type, which stay too. */
export const FORMULAS = new RegExp(
  [
    `[\\p{L}\\d().^/]*[${SMALL}][\\p{L}\\d().^/${SMALL}]*(?<!\\.)`, // bᵐ, 10⁻³
    'O\\([^)]*\\)+', // O(b^(m/2))
    '\\d[\\d.]* × (?=10[⁰¹²³⁴-⁹])',
    '\\b[bmk] [=≤] \\d+',
    '[A-Z]\\d+|A–O|\\[y, x\\]', // places on the board and in a picture
    '\\b0, O, 1\\b|⌘\\S+', // what is not in a room code, ⌘⇧4
    '(?:[a-z]+-)+\\d[\\d.]*(?:-[a-z]+)*|\\d\\.\\d-[a-z-]+', // gemini-3.5-flash, 3.5-flash
    '/api[\\w/]*',
  ].join('|'),
  'u',
);

/** A text with everything changed but what the pattern finds. */
export function changedAround(kept: RegExp, text: string, change: (part: string) => string): string {
  let changed = '';
  let at = 0;
  for (const { 0: found, index } of text.matchAll(kept)) {
    changed += change(text.slice(at, index)) + found;
    at = index + found.length;
  }
  return changed + change(text.slice(at));
}

/** A pattern that finds any of the others. The one that has found something is the name of its group. */
export const tokens = (patterns: Readonly<Record<string, RegExp>>): RegExp =>
  new RegExp(
    Object.entries(patterns)
      .map(([name, { source }]) => `(?<${name}>${source})`)
      .join('|'),
    'gu',
  );

/** What was found, by the name of its group. */
type Found = Readonly<Partial<Record<string, string>>>;

/** Writes every match of a pattern with named groups anew. */
export const replaceTokens = (text: string, pattern: RegExp, write: (found: Found, whole: string) => string): string =>
  text.replace(pattern, (whole: string, ...rest: unknown[]) => write(rest.at(-1) as Found, whole));

/** A text without its values, its choices and its bold marks. */
export const withoutMarkup = (text: string): string =>
  text.replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}]/g, ' ');

/** The words of a text in letters, without the names of models. */
export const wordsOf = (text: string): string[] =>
  withoutMarkup(text)
    .replace(/(?:[a-z]+-)+\d[\w.-]*/g, ' ')
    .match(/\p{L}+/gu) ?? [];
