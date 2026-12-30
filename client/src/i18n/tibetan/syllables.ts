// The parts of a Tibetan syllable. Tibetan writes letters that are no longer heard, in front of, above, below and
// behind the one the syllable is named after, and does not mark that one: "བསྒྲུབས" is b, s over g over r, u, b, s.
// The scripts made after Tibetan need to know which is which.

/** The letters in Wylie's transliteration, in the order of the alphabet, and five for the sounds of other languages. */
export const ALPHABET = "k kh g ng c ch j ny t th d n p ph b m ts tsh dz w zh z ' y r l sh s h a T Th D N Sh".split(
  ' ',
);
const LETTERS = Object.fromEntries(
  [...'ཀཁགངཅཆཇཉཏཐདནཔཕབམཙཚཛཝཞཟའཡརལཤསཧཨཊཋཌཎཥ'].map((letter, i) => [letter, ALPHABET[i]]),
);
const VOWELS: Record<string, string> = { 'ི': 'i', 'ུ': 'u', 'ེ': 'e', 'ོ': 'o' };
/** A letter below another one has its own place in Unicode, 0x50 further on, and a w has a small form there. */
const BELOW = 0x50;
const SMALL_W = '\u0fad';

/** The letter that stands below another one. */
const letterOf = (below: string): string =>
  below === SMALL_W ? 'ཝ' : String.fromCharCode(below.charCodeAt(0) - BELOW);

/** A syllable by its parts. */
export interface Syllable {
  /** A letter in front: g, d, b, m or '. */
  before: string;
  /** The stack, from top to bottom, in Wylie's letters. */
  stack: string[];
  /** a, i, u, e or o. */
  vowel: string;
  /** The letters behind it, and endings joined to it: ["'i"] in "པའི". */
  after: string[];
}

/** Letters on top of each other with their vowel. */
interface Unit {
  stack: string[];
  vowel: string;
}

/** The stacks of a syllable, from left to right. */
function unitsOf(syllable: string): Unit[] {
  const units: Unit[] = [];
  for (const sign of syllable) {
    const unit = units.at(-1);
    if (LETTERS[sign]) units.push({ stack: [LETTERS[sign]], vowel: '' });
    else if (unit && VOWELS[sign]) unit.vowel = VOWELS[sign];
    else if (unit && /[\u0f90-\u0fbc]/.test(sign)) unit.stack.push(LETTERS[letterOf(sign)]);
    else throw new Error(`No Tibetan letter: ${sign} in ${syllable}`);
  }
  return units;
}

/** Endings that are written as a syllable of their own without a dot between: "པའི", "ལའང", "རམ" is no such. */
const isEnding = (unit: Unit, next: Unit | undefined): boolean =>
  unit.stack.join() === "'" &&
  (unit.vowel ? !next || next.stack.join() === 's' : /^(?:m|ng)$/.test(next?.stack.join() ?? ''));

/** Dzongkha writes "དཀརཔོ" in one: "པོ" and "མོ" are an ending there. */
const isShortened = ({ stack, vowel }: Unit): boolean => vowel === 'o' && /^[pm]$/.test(stack.join());

/** The place of the letter the syllable is named after. */
function rootOf(units: Unit[]): number {
  const marked = units.findIndex(({ stack, vowel }) => stack.length > 1 || vowel);
  if (marked >= 0 && marked < 2) return marked;
  if (marked >= 0 && !isShortened(units[marked])) return marked;
  const letters = units.map(({ stack }) => stack[0]);
  if (letters.length < 3 || !/^[gdbm']$/.test(letters[0])) return 0;
  // "གངས" is ga-ng-s, "བདག" is b-da-g
  return letters.length === 3 && letters[2] === 's' && /^(?:g|ng|b|m)$/.test(letters[1]) ? 0 : 1;
}

/** Takes a syllable apart. */
export function parse(syllable: string): Syllable {
  const units = unitsOf(syllable);
  const at = units.findIndex((unit, i) => i > 0 && isEnding(unit, units[i + 1]));
  const ending = at < 0 ? [] : units.splice(at);
  // before such an ending the syllable is open, so its last letter is the one it is named after: "མདའི"
  const marked = units.some(({ stack, vowel }) => stack.length > 1 || vowel);
  const root = ending.length && !marked ? units.length - 1 : rootOf(units);
  return {
    before: units
      .slice(0, root)
      .map(({ stack }) => stack[0])
      .join(''),
    stack: units[root].stack,
    vowel: units[root].vowel || 'a',
    after: [
      ...units.slice(root + 1).map(({ stack, vowel }) => stack[0] + vowel),
      ...(ending.length ? [ending.map(({ stack, vowel }, i) => stack[0] + (vowel || (i ? '' : 'a'))).join('')] : []),
    ],
  };
}

const LETTER = '[\u0f40-\u0fbc]';
/** The dot behind a syllable, and the stroke behind a sentence. */
const TSHEG = '\u0f0b';
const SHAD = '\u0f0d';

/** What stands between and behind the syllables in a script. */
export interface Marks {
  /** Between two syllables. */
  between: string;
  /** Behind a syllable before something else than a syllable. Tibetan has a dot there too. */
  last: string;
  /** Behind a sentence or a part of one. */
  stop: string;
}

/** Behind ཀ and ག a space is enough: their stem stands for the mark that ends a sentence. */
const LEFT_OUT = new RegExp(`(?<=[ཀག])(?=[ \\n](?:${LETTER}|[\\p{L}\\p{N}“{(<]))`, 'gu');

/** A text with every syllable written by `write`. */
export function eachSyllable(text: string, write: (syllable: Syllable) => string, marks: Marks): string {
  const syllable = new RegExp(`(${LETTER}+)(${TSHEG}?)(?=(${LETTER}?))`, 'gu');
  return text
    .replace(LEFT_OUT, SHAD)
    .replace(syllable, (_, letters: string, dot: string, next: string) => {
      const mark = next ? marks.between : marks.last;
      return write(parse(letters)) + (dot && mark);
    })
    .replaceAll(SHAD, marks.stop);
}
