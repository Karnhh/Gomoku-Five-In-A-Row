// Tibetan in the scripts that Tibetan monks made for the Mongol empire and for Mongolia: 'Phags-pa (1269), still
// seen on seals, and Zanabazar's square script and Soyombo (1686). All three were made to write Tibetan too.
import { signFor } from '../letterTable.ts';
import { ALPHABET, eachSyllable, type Syllable } from './syllables.ts';

/** The letters of a script in the order of the Tibetan alphabet, which all three share. */
const alphabet = (signs: string): Map<string, string> => new Map([...signs].map((sign, i) => [ALPHABET[i], sign]));

/** The signs for some letters, in the same order. */
const signsFor = (from: string, to: string): Map<string, string> =>
  new Map([...to].map((sign, i) => [from.split(' ')[i], sign]));

/** The endings of a syllable as letters again: "'i" is an ' with an i. */
function* endings(after: string[]): Generator<{ letter: string; vowel: string }> {
  for (const part of after) {
    const [, vowel = '', rest = ''] = part.match(/^'([aiueo])(\w*)$/) ?? [];
    yield { letter: vowel ? "'" : part, vowel: vowel === 'a' ? '' : vowel };
    if (rest) yield { letter: rest, vowel: '' };
  }
}

const PHAGS_PA = alphabet('ꡀꡁꡂꡃꡄꡅꡆꡇꡈꡉꡊꡋꡌꡍꡎꡏꡐꡑꡒꡓꡔꡕꡖꡗꡘꡙꡚꡛꡜꡝꡩꡪꡫꡬ');
const PHAGS_PA_VOWELS = signsFor('i u e o', 'ꡞꡟꡠꡡ');
const PHAGS_PA_BELOW = signsFor('w y r', '\u{a867}\u{a868}\u{a871}');
const PHAGS_PA_R = '\u{a872}';

/** The first letter of a stack stands above the others, unless it is a letter with an l or a w below. */
const hasTop = (stack: readonly string[]): boolean => stack.length > 1 && !/^[lw]$/.test(stack[1]);

/** The letters of a stack, one below the other in one column. */
function phagsPaStack(stack: readonly string[]): string {
  const [first, ...others] = stack;
  const top = first === 'r' && hasTop(stack) ? PHAGS_PA_R : signFor(first, PHAGS_PA);
  return top + others.map((letter) => PHAGS_PA_BELOW.get(letter) ?? signFor(letter, PHAGS_PA)).join('');
}

/** Letters behind the stack, each with the sign of its vowel. */
const spelledEndings = (after: string[], letters: ReadonlyMap<string, string>, vowels: ReadonlyMap<string, string>) =>
  [...endings(after)].map(({ letter, vowel }) => signFor(letter, letters) + (vowels.get(vowel) ?? '')).join('');

/** A Tibetan text in 'Phags-pa. The letters of a syllable hang together in a row, and a space parts the syllables. */
export const inPhagsPa = (text: string): string =>
  eachSyllable(
    text,
    ({ before, stack, vowel, after }: Syllable) =>
      (PHAGS_PA.get(before) ?? '') +
      phagsPaStack(stack) +
      (PHAGS_PA_VOWELS.get(vowel) ?? '') +
      spelledEndings(after, PHAGS_PA, PHAGS_PA_VOWELS),
    { between: ' ', last: '', stop: '\u00a0꡶' },
  );

/** The signs of a script whose letters stand in stacks as in Tibetan. */
interface Signs {
  letters: Map<string, string>;
  vowels: Map<string, string>;
  /** Small forms of the first letter of a stack, and of the later ones. */
  above: Map<string, string>;
  below: Map<string, string>;
  /** Puts the next letter below. */
  joiner: string;
  dot: string;
  stop: string;
}

/** A script that writes Tibetan stack for stack. */
class StackedScript {
  private readonly signs: Signs;

  constructor(signs: Signs) {
    this.signs = signs;
  }

  /** The letters of a stack. */
  private stack(stack: string[]): string {
    const above = hasTop(stack) ? this.signs.above.get(stack[0]) : undefined;
    const [first, ...others] = above ? stack.slice(1) : stack;
    return (above ?? '') + signFor(first, this.signs.letters) + others.map((letter) => this.below(letter)).join('');
  }

  /** A letter that is not the first one of its stack. */
  private below(letter: string): string {
    return this.signs.below.get(letter) ?? this.signs.joiner + signFor(letter, this.signs.letters);
  }

  /** A Tibetan text in this script. */
  write(text: string): string {
    const { letters, vowels } = this.signs;
    return eachSyllable(
      text,
      ({ before, stack, vowel, after }) =>
        (letters.get(before) ?? '') +
        this.stack(stack) +
        (vowels.get(vowel) ?? '') +
        spelledEndings(after, letters, vowels),
      { between: this.signs.dot, last: '', stop: this.signs.stop },
    );
  }
}

const SOYOMBO = new StackedScript({
  letters: alphabet('𑩜𑩝𑩞𑩠𑩡𑩢𑩣𑩥𑩫𑩬𑩭𑩯𑩰𑩱𑩲𑩴𑩵𑩶𑩷𑩾𑩸𑩹𑩺𑩻𑩼𑩽𑩿𑪁𑪂𑩐𑩦𑩧𑩨𑩪𑪀'),
  vowels: signsFor('i u e o', '\u{11a51}\u{11a53}\u{11a54}\u{11a55}'),
  above: signsFor('r l s', '\u{11a86}\u{11a87}\u{11a89}'),
  below: new Map(),
  joiner: '\u{11a99}',
  dot: '\u{11a9a}',
  stop: '\u{11a9b}',
});
/** A Tibetan text in Soyombo. */
export const inSoyombo = (text: string): string => SOYOMBO.write(text);

const ZANABAZAR = new StackedScript({
  letters: alphabet('𑨋𑨌𑨍𑨏𑨐𑨑𑨒𑨓𑨙𑨚𑨛𑨝𑨞𑨟𑨠𑨢𑨣𑨤𑨥𑨭𑨧𑨨𑨩𑨪𑨫𑨬𑨮𑨰𑨱𑨀𑨔𑨕𑨖𑨘𑨯'),
  vowels: signsFor('i u e o', '\u{11a01}\u{11a03}\u{11a04}\u{11a06}'),
  above: signsFor('r', '\u{11a3a}'),
  below: signsFor('y r l w', '\u{11a3b}\u{11a3c}\u{11a3d}\u{11a3e}'),
  joiner: '\u{11a47}',
  dot: '\u{11a41}',
  stop: '\u{11a42}',
});
/** A Tibetan text in Zanabazar's square script. */
export const inZanabazar = (text: string): string => ZANABAZAR.write(text);
