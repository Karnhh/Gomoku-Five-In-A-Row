// Takes Konkani words in Devanagari apart, for the scripts that write them as they are spoken. Devanagari does not
// show where the a in every letter is silent: "करता" is karta. The rule is that of the article on Konkani alphabets:
// the last a is silent, and one between a syllable with a vowel and another one is too.

export interface Syllable {
  /** Devanagari consonants; none if the syllable starts with its vowel. */
  consonants: string;
  /** The sign or letter of its vowel in the form of a sign, "" for the a that is not written, null if there is none. */
  vowel: string | null;
  /** The dot above it. */
  nasal: boolean;
}

const VOWEL_LETTERS: Record<string, string> = {
  ...{ अ: '', आ: 'ा', इ: 'ि', ई: 'ी', उ: 'ु', ऊ: 'ू', ऋ: 'ृ', ऍ: 'ॅ', ए: 'े', ऐ: 'ै', ऑ: 'ॉ', ओ: 'ो', औ: 'ौ' },
};
const SYLLABLE = /([क-हऱळ](?:्[क-हऱळ])*)(्|[ा-ौॅॉृ]?)([ंँ]?)|(अॅ|[अ-औऍऑऋ])([ंँ]?)/y;

/** Where a word has parts that keep their a's to themselves: "खेळ|गडो", "कर|तना" (while doing), "कर|तलो" (will do). */
const JOINTS = new RegExp(
  [
    '(?<=^खेळ)(?=गड)|(?<=^संकेत)(?=थळ)|(?<=^पाठ्य)(?=पुस्त)|(?<=^वाक्य)(?=रचणूक)|(?<=^अर्द)(?=चाल)|(?<=^बुद्धि)(?=बळ)|(?<=^ब्राव)(?=झर)|(?<=^(?:उप|प्र))(?=करण)',
    '(?=कडेन|कडल्यान)|(?<=^(?:जा|ये|दि|व))(?=तल)',
    '(?<=[क-हळ])(?=[तट](?:ना$|नांय?$|कच$|ल(?:[ािीेो]|्य[ोा])(?:ंच?)?$))',
  ].join('|'),
);

function split(word: string): Syllable[] {
  const syllables: Syllable[] = [];
  SYLLABLE.lastIndex = 0;
  while (SYLLABLE.lastIndex < word.length) {
    const at = SYLLABLE.lastIndex;
    const found = SYLLABLE.exec(word);
    if (!found) throw new Error(`No Konkani syllable at "${word.slice(at)}" in "${word}"`);
    const [, consonants = '', sign, dot, letter, letterDot] = found;
    const vowel = letter === undefined ? (sign === '्' ? null : sign) : letter === 'अॅ' ? 'ॅ' : VOWEL_LETTERS[letter];
    syllables.push({ consonants, vowel, nasal: Boolean(dot || letterDot) });
  }
  return syllables;
}

/** Not in "दाखयात" and "दाखयिल्ली", whose verb ends in ya. */
const isVerbInYa = (next: Syllable, after?: Syllable) =>
  next.consonants === 'य' && (next.vowel === 'ि' || (next.vowel === 'ा' && !next.nasal && after?.consonants === 'त'));

/** Finds the silent a's from the end of the word. */
function silenced(syllables: Syllable[]): Syllable[] {
  for (let i = syllables.length - 1; i > 0; i--) {
    const [before, syllable, next, after] = syllables.slice(i - 1, i + 3);
    if (syllable.vowel !== '' || syllable.nasal || !syllable.consonants || before.vowel === null) continue;
    const isLast = !next;
    // between two vowels, unless three consonants would meet
    const isBetween =
      next &&
      next.vowel !== null &&
      next.consonants &&
      !syllable.consonants.includes('्') &&
      !/्(?!य$)/.test(next.consonants) &&
      !isVerbInYa(next, after);
    if (isLast || isBetween || syllable.consonants === 'य') syllable.vowel = null;
  }
  return syllables;
}

/** The syllables of a word as it is spoken. */
export const spoken = (word: string): Syllable[] => word.split(JOINTS).flatMap((part) => silenced(split(part)));
