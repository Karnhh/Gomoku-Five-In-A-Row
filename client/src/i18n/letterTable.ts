// Scripts that are written letter by letter from another one.

/** Letters that follow each other in Unicode, in the same order as those of the text. */
export const inOrder = (letters: string, first: number): [string, string][] =>
  [...letters].map((letter, i) => [letter, String.fromCodePoint(first + i)]);

/** Two rows of signs, one under the other: each sign of the first row stands for the one below it. */
export function inRows(signs: string, below: string): Map<string, string> {
  const row = below.split(' ');
  return new Map(signs.split(' ').map((sign, i) => [sign, row[i]]));
}

/** The sign for a letter that a script has for sure. */
export function signFor(letter: string, signs: ReadonlyMap<string, string>): string {
  const sign = signs.get(letter);
  if (sign === undefined) throw new Error(`No sign for "${letter}"`);
  return sign;
}

/** Spells words letter by letter, and complains about a letter it does not know. */
export class LetterTable {
  private readonly script: string;
  private readonly letters: ReadonlyMap<string, string>;

  /** Letters written like another one of the text are in `same`. */
  constructor(script: string, letters: Iterable<[string, string]>, same: Readonly<Record<string, string>> = {}) {
    this.script = script;
    const table = new Map(letters);
    for (const [letter, like] of Object.entries(same)) table.set(letter, signFor(like, table));
    this.letters = table;
  }

  /** The word in the letters of the script. */
  spell(word: string): string {
    return [...word]
      .map((letter) => {
        const written = this.letters.get(letter);
        if (written === undefined) throw new Error(`No ${this.script} letter for ${letter} in "${word}"`);
        return written;
      })
      .join('');
  }
}
