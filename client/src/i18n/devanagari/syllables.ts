// Takes words in Devanagari apart, for the scripts that write them as they are spoken. Devanagari does not show where
// the a in every letter is silent: "करता" is karta. The rule is that of the article on Konkani alphabets, and it holds
// for the languages of the north too: the last a is silent, and one between a syllable with a vowel and another one is.

/** One syllable as it is written. */
export interface Syllable {
  /** Devanagari consonants; none if the syllable starts with its vowel. */
  consonants: string;
  /** The sign or letter of its vowel in the form of a sign, "" for the a that is not written, null if there is none. */
  vowel: string | null;
  /** The dot above it. */
  nasal: boolean;
}

// prettier-ignore
const VOWEL_LETTERS: Record<string, string> = {
  अ: '', आ: 'ा', इ: 'ि', ई: 'ी', उ: 'ु', ऊ: 'ू', ऋ: 'ृ', ऍ: 'ॅ', ए: 'े', ऐ: 'ै', ऑ: 'ॉ', ओ: 'ो', औ: 'ौ',
  अॅ: 'ॅ',
};
/** Consonants with the sign of a vowel and a dot, or the letter of a vowel with a dot. */
const SYLLABLE = /([क-हऱळ]़?(?:्[क-हऱळ]़?)*)(्|[ा-ौॅॉृ]?)([ंँ]?)|(अॅ|[अ-औऍऑऋ])([ंँ]?)/y;

/** What a language does in its own way. */
export interface Speech {
  /** Matches the places inside a word where a part begins that keeps its a's to itself. */
  joints?: RegExp;
  /** Whether an a before these two syllables is heard all the same. */
  isHeard?(next: Syllable, after?: Syllable): boolean;
  /** Whether the last a of a word is heard. */
  isLastHeard?(syllable: Syllable, before: Syllable): boolean;
  /** Consonants whose a is never heard. */
  bare?: string;
}

/** The vowel that a sign shows; the sign of silence shows that there is none. */
const signOf = (sign: string): string | null => (sign === '्' ? null : sign);

/** The syllables of a word as they are written. */
function split(word: string): Syllable[] {
  const syllables: Syllable[] = [];
  SYLLABLE.lastIndex = 0;
  while (SYLLABLE.lastIndex < word.length) {
    const at = SYLLABLE.lastIndex;
    const found = SYLLABLE.exec(word);
    if (!found) throw new Error(`No syllable at "${word.slice(at)}" in "${word}"`);
    const [, consonants = '', sign = '', dot, letter, letterDot]: (string | undefined)[] = found;
    const vowel = letter ? VOWEL_LETTERS[letter] : signOf(sign);
    syllables.push({ consonants, vowel, nasal: Boolean(dot || letterDot) });
  }
  return syllables;
}

/** Without the a between them, more than two consonants would meet. */
const wouldCrowd = (syllable: Syllable, next: Syllable): boolean =>
  syllable.consonants.includes('्') || /्(?!य$)/.test(next.consonants);

/** Finds the silent a's from the end of the word. */
function silenced(
  syllables: Syllable[],
  { isHeard = () => false, isLastHeard = () => false, bare = '' }: Speech,
): Syllable[] {
  const spoken = [...syllables];
  for (let i = spoken.length - 1; i > 0; i--) {
    const [before, syllable] = [spoken[i - 1], spoken[i]];
    const [next, after]: (Syllable | undefined)[] = [spoken[i + 1], spoken[i + 2]];
    const hasOnlyA = syllable.vowel === '' && !syllable.nasal && syllable.consonants !== '';
    if (!hasOnlyA || before.vowel === null) continue;
    const isBetweenVowels = Boolean(next?.consonants) && next.vowel !== null;
    const isSilent =
      (!next && !isLastHeard(syllable, before)) ||
      (isBetweenVowels && !wouldCrowd(syllable, next) && !isHeard(next, after));
    if (isSilent || syllable.consonants === bare) spoken[i] = { ...syllable, vowel: null };
  }
  return spoken;
}

/** Gives the syllables of a word as it is spoken. */
export const speaker =
  (speech: Speech = {}) =>
  (word: string): Syllable[] =>
    word.split(speech.joints ?? /(?!)/).flatMap((part) => silenced(split(part), speech));
