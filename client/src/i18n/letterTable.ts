// Scripts that are written letter by letter from another one.

/** Letters that follow each other in Unicode, in the same order as those of the text. */
export const inOrder = (letters: string, first: number): [string, string][] =>
  [...letters].map((letter, i) => [letter, String.fromCodePoint(first + i)]);

export class LetterTable {
  readonly #script: string;
  readonly #letters: ReadonlyMap<string, string>;

  /** Letters written like another one of the text are in `same`. */
  constructor(script: string, letters: Iterable<[string, string]>, same: Readonly<Record<string, string>> = {}) {
    this.#script = script;
    const table = new Map(letters);
    for (const [letter, like] of Object.entries(same)) table.set(letter, table.get(like)!);
    this.#letters = table;
  }

  spell(word: string): string {
    return [...word]
      .map((letter) => {
        const written = this.#letters.get(letter);
        if (written === undefined) throw new Error(`No ${this.#script} letter for ${letter} in "${word}"`);
        return written;
      })
      .join('');
  }
}
