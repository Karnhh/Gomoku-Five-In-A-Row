// Balinese in its own script, with the eighteen letters that schools teach. A letter is a syllable with an a; signs
// around it change the vowel or close the syllable, and a consonant without a vowel takes the next one below it, also
// from the next word: the script has no spaces. The rules are those of "Pasang Aksara Bali".
import { FORMULAS, MARKS } from '../markup.ts';
import { spelledWords } from '../spelledWords.ts';

const LETTERS: Record<string, string> = {
  ...{ h: 'ᬳ', n: 'ᬦ', c: 'ᬘ', r: 'ᬭ', k: 'ᬓ', d: 'ᬤ', t: 'ᬢ', s: 'ᬲ', w: 'ᬯ' },
  ...{ l: 'ᬮ', m: 'ᬫ', g: 'ᬕ', b: 'ᬩ', ŋ: 'ᬗ', p: 'ᬧ', j: 'ᬚ', y: 'ᬬ', ñ: 'ᬜ' },
};
const VOWELS: Record<string, string> = { a: '', i: 'ᬶ', u: 'ᬸ', e: 'ᭂ', é: 'ᬾ', o: 'ᭀ' };
/** Signs that close a syllable: ng, r and h. */
const CLOSING: Record<string, string> = { ŋ: 'ᬂ', r: 'ᬃ', h: 'ᬄ' };
/** r and l have letters, and signs below another one, that hold the e of "peteng". */
const WITH_E: Record<string, readonly [letter: string, below: string]> = { r: ['ᬋ', 'ᬺ'], l: ['ᬍ', 'ᬼ'] };
/** "adeg-adeg", the sign that takes the vowel away. */
const SILENT = '᭄';
/** Shows that sign instead of stacking a third letter: "tamblang". */
const UNSTACKED = '\u200c';
/** An invisible place where a line may end. */
const BREAK = '\u200b';

/** How words from other languages are said. */
const SAID: Record<string, string> = {
  ...{ online: 'onlain', offline: 'oplain', browser: 'brosér', mouse: 'mos', zoom: 'sum', notebook: 'notbuk' },
  ...{
    thailand: 'tailan',
    valentine: 'walentin',
    halloween: 'hélowin',
    loy: 'loi',
    krathong: 'kratong',
    tic: 'tik',
    tac: 'tak',
    toe: 'to',
  },
  ...{
    khamhaeng: 'kamhéng',
    disk: 'disk',
    ushabti: 'usabti',
    typescript: 'taipskrip',
    sue: 'su',
    thai: 'tai',
    lai: 'lai',
  },
};
/** Two letters for one sound, and letters the script does not have. */
const SOUNDS: readonly (readonly [RegExp, string])[] = [
  [/ê/g, 'e'],
  [/ng/g, 'ŋ'],
  [/ny|n(?=[cj])/g, 'ñ'],
  [/kh|q/g, 'k'],
  [/x/g, 'ks'],
  [/[fv]/g, 'p'],
  [/z/g, 'j'],
  // "tiang" is one syllable, "buah" too: the i and u in front of a vowel are y and w
  [/(?<=(?:^|[aiueéo])[^aiueéo]?)(?<=[^aiueéo])i(?=[aueéo])/g, 'y'],
  [/(?<=(?:^|[aiueéo])[^aiueéo]?)(?<=[^aiueéo])u(?=[aieéo])/g, 'w'],
];
const soundsOf = (word: string): string =>
  SOUNDS.reduce((sounds, [letters, sound]) => sounds.replace(letters, sound), SAID[word] ?? word);

const isVowel = (sound: string | undefined): boolean => sound !== undefined && sound in VOWELS;

/** Words that follow each other without a mark between them. */
class Phrase {
  #written = '';
  /** How many letters stand below each other at the end. */
  #stack = 0;

  constructor(words: readonly string[]) {
    for (const word of words) this.#add([...word]);
  }

  /** A consonant at the end of the phrase shows that it has no vowel. */
  toString(): string {
    return this.#written;
  }

  #add(sounds: string[]): void {
    // a word that begins with a vowel is written with an h, and one inside a word too
    const letters = sounds.flatMap((sound, i) =>
      isVowel(sound) && (!i || isVowel(sounds[i - 1])) ? ['h', sound] : sound,
    );
    const hangs = this.#written.endsWith(SILENT);
    if (this.#written && !hangs) this.#written += BREAK;
    if (hangs) this.#written = this.#written.replace(/.᭄$/u, `${BREAK}$&`);
    letters.forEach((sound, i) => {
      const [before, next] = [letters[i - 1], letters[i + 1]];
      if (isVowel(sound)) this.#vowel(before, sound);
      else if (sound in CLOSING && isVowel(before) && !isVowel(next)) this.#close(CLOSING[sound]);
      else this.#consonant(sound, isVowel(next));
    });
  }

  #consonant(sound: string, hasVowel: boolean): void {
    const isBelow = this.#written.endsWith(SILENT);
    if (isBelow && this.#stack > 1 && !/[ryw]/.test(sound)) {
      this.#written = this.#unstacked();
      this.#stack = 2;
    } else this.#stack = isBelow ? this.#stack + (/[ryw]/.test(sound) ? 0 : 1) : 1;
    if (!(sound in LETTERS)) throw new Error(`No Balinese letter for ${sound}`);
    this.#written += LETTERS[sound] + (hasVowel ? '' : SILENT);
  }

  /** The first two of three letters come apart. */
  #unstacked(): string {
    return this.#written.replace(/᭄(?=.᭄$)/u, SILENT + UNSTACKED);
  }

  #vowel(consonant: string, vowel: string): void {
    const own = vowel === 'e' && WITH_E[consonant];
    if (!own) this.#written += VOWELS[vowel];
    else if (this.#written.endsWith(SILENT + LETTERS[consonant])) this.#written = this.#written.slice(0, -2) + own[1];
    else this.#written = this.#written.slice(0, -1) + own[0];
  }

  #close(sign: string): void {
    this.#written += sign;
  }
}

const POINTED: Record<string, string> = { ',': '᭞', ';': '᭞', '.': '᭟', ':': '᭝' };
/** A mark that ends a phrase, but not those of a message or the one behind the number of a heading. */
const PUNCTUATION = new RegExp(`(${MARKS.source}|${FORMULAS.source})|(?<!^\\d+)[,;.:](?=[\\s<”)}]|$)`, 'gu');

const spelled = spelledWords('\\w+(?:[ -]\\w+)*', (words) =>
  new Phrase(words.toLowerCase().split(/[ -]/).map(soundsOf)).toString(),
);

export const inBalineseScript = (text: string): string =>
  spelled(text).replace(PUNCTUATION, (mark, kept?: string) => kept ?? POINTED[mark]);
