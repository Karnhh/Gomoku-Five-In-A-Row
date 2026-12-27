// What in a text is not words: the marks format.ts reads, and formulas. For the scripts that write a text in
// other signs, and for the tests that look at its words.

/** Marks of a message, which stay in any script: values, choices and bold words. */
export const MARKS = /\{\w+, (?:plural|select),|(?:=\d+|zero|one|two|few|many|other|yes|no) \{|\{\w+\}|<\/?b>|[{}#]/;

/** Formulas, coordinates, names of files, and characters to type (0 and 1 in a room code, ⌘⇧4), which stay too. */
export const FORMULAS =
  /[\p{L}\d().^/]*[⁰¹²³⁴-⁹₀-₉ᵐₙ][\p{L}\d().^/⁰¹²³⁴-⁹₀-₉ᵐₙ]*(?<!\.)|O\([^)]*\)+|\d[\d.]* × (?=10[⁰¹²³⁴-⁹])|\b[bmk] [=≤] \d+|[A-Z]\d+|A–O|\[y, x\]|\b0, O, 1\b|⌘\S+|(?:[a-z]+-)+\d[\d.]*(?:-[a-z]+)*|\d\.\d-[a-z-]+|\/api[\w/]*/u;

/** A text without its values, its choices and its bold marks. */
export const withoutMarkup = (text: string): string =>
  text.replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>|[{}]/g, ' ');

/** The words of a text in letters, without the names of models. */
export const wordsOf = (text: string): string[] =>
  withoutMarkup(text)
    .replace(/(?:[a-z]+-)+\d[\w.-]*/g, ' ')
    .match(/\p{L}+/gu) ?? [];
