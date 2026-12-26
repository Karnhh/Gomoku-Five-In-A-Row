// Tibetan in the scripts that Tibetan monks made for the Mongol empire and for Mongolia: 'Phags-pa (1269), still
// seen on seals, and Zanabazar's square script and Soyombo (1686). All three were made to write Tibetan too.
import { eachSyllable, type Syllable } from './syllables.ts';

/** Wylie's letters in the order of the alphabet, which the scripts share. */
const ORDER = "k kh g ng c ch j ny t th d n p ph b m ts tsh dz w zh z ' y r l sh s h a".split(' ');
const letters = (signs: string) => new Map([...signs].map((sign, i) => [ORDER[i], sign]));
const signs = (from: string, to: string) => new Map([...to].map((sign, i) => [from.split(' ')[i], sign]));

/** The endings of a syllable as letters again: "'i" is an ' with an i. */
function* endings(after: string[]): Generator<{ letter: string; vowel: string }> {
  for (const part of after) {
    const [, vowel = '', rest = ''] = part.match(/^'([aiueo])(\w*)$/) ?? [];
    yield { letter: vowel ? "'" : part, vowel: vowel === 'a' ? '' : vowel };
    if (rest) yield { letter: rest, vowel: '' };
  }
}

const PHAGS_PA = letters('ꡀꡁꡂꡃꡄꡅꡆꡇꡈꡉꡊꡋꡌꡍꡎꡏꡐꡑꡒꡓꡔꡕꡖꡗꡘꡙꡚꡛꡜꡝ');
const PHAGS_PA_VOWELS = signs('i u e o', 'ꡞꡟꡠꡡ');
const PHAGS_PA_BELOW = signs('w y r', '\u{a867}\u{a868}\u{a871}');
const PHAGS_PA_R = '\u{a872}';

/** The letters of a syllable hang together in a row, and a space parts the syllables. */
export const inPhagsPa = (text: string): string =>
  eachSyllable(
    text,
    ({ before, stack, vowel, after }: Syllable) => {
      const root = stack.map((letter, i) => {
        if (i === 0)
          return letter === 'r' && stack.length > 1 && !/^[lw]$/.test(stack[1]) ? PHAGS_PA_R : PHAGS_PA.get(letter)!;
        return PHAGS_PA_BELOW.get(letter) ?? PHAGS_PA.get(letter)!;
      });
      const end = [...endings(after)].map(
        ({ letter, vowel: v }) => PHAGS_PA.get(letter)! + (PHAGS_PA_VOWELS.get(v) ?? ''),
      );
      return (PHAGS_PA.get(before) ?? '') + root.join('') + (PHAGS_PA_VOWELS.get(vowel) ?? '') + end.join('');
    },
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

class StackedScript {
  private readonly signs: Signs;

  constructor(signs: Signs) {
    this.signs = signs;
  }

  private stack(stack: string[]): string {
    const above = stack.length > 1 && !/^[lw]$/.test(stack[1]) ? this.signs.above.get(stack[0]) : undefined;
    const rest = above ? stack.slice(1) : stack;
    const row = rest.map((letter, i) =>
      i === 0
        ? this.signs.letters.get(letter)!
        : (this.signs.below.get(letter) ?? this.signs.joiner + this.signs.letters.get(letter)!),
    );
    return (above ?? '') + row.join('');
  }

  write(text: string): string {
    const single = (letter: string, vowel: string) =>
      this.signs.letters.get(letter)! + (this.signs.vowels.get(vowel) ?? '');
    return eachSyllable(
      text,
      ({ before, stack, vowel, after }) =>
        (this.signs.letters.get(before) ?? '') +
        this.stack(stack) +
        (this.signs.vowels.get(vowel) ?? '') +
        [...endings(after)].map(({ letter, vowel: v }) => single(letter, v)).join(''),
      { between: this.signs.dot, last: '', stop: this.signs.stop },
    );
  }
}

const SOYOMBO = new StackedScript({
  letters: letters('𑩜𑩝𑩞𑩠𑩡𑩢𑩣𑩥𑩫𑩬𑩭𑩯𑩰𑩱𑩲𑩴𑩵𑩶𑩷𑩾𑩸𑩹𑩺𑩻𑩼𑩽𑩿𑪁𑪂𑩐'),
  vowels: signs('i u e o', '\u{11a51}\u{11a53}\u{11a54}\u{11a55}'),
  above: signs('r l s', '\u{11a86}\u{11a87}\u{11a89}'),
  below: new Map(),
  joiner: '\u{11a99}',
  dot: '\u{11a9a}',
  stop: '\u{11a9b}',
});
export const inSoyombo = (text: string): string => SOYOMBO.write(text);

const ZANABAZAR = new StackedScript({
  letters: letters('𑨋𑨌𑨍𑨏𑨐𑨑𑨒𑨓𑨙𑨚𑨛𑨝𑨞𑨟𑨠𑨢𑨣𑨤𑨥𑨭𑨧𑨨𑨩𑨪𑨫𑨬𑨮𑨰𑨱𑨀'),
  vowels: signs('i u e o', '\u{11a01}\u{11a03}\u{11a04}\u{11a06}'),
  above: signs('r', '\u{11a3a}'),
  below: signs('y r l w', '\u{11a3b}\u{11a3c}\u{11a3d}\u{11a3e}'),
  joiner: '\u{11a47}',
  dot: '\u{11a41}',
  stop: '\u{11a42}',
});
export const inZanabazar = (text: string): string => ZANABAZAR.write(text);
