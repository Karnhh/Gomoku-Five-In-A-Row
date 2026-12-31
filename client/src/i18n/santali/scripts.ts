// Santali in the scripts of its neighbors, all in use beside Ol Chiki: Latin letters with the marks of the dictionary
// of P. O. Bodding, Devanagari in Jharkhand, Bengali letters in Bangladesh and West Bengal, and those of Odisha.
import { capitalsOf } from '../capitals.ts';
import { inRows, signFor } from '../letterTable.ts';
import { FULL_STOP } from '../pointed.ts';
import { digitsFrom } from '../signs.ts';

const WORD = /[ᱚ-ᱽ]+/gu;
const olChikiDigits = digitsFrom('᱐');
/** Numbers in 0–9, and the marks that end a sentence as full stops. */
const digits = (text: string): string => olChikiDigits(text).replace(/[᱾᱿]/g, '.');

/** A letter with the signs behind it. */
interface Sound {
  letter: string;
  isBreathed: boolean;
  isNasal: boolean;
  /** The vowels of "gạḍi", which the neighbors do not have. */
  isOpen: boolean;
  /** b, d, j and g at the end of a syllable are cut off in the throat. */
  isChecked: boolean;
}

const isVowel = (letter: string | undefined): boolean => letter !== undefined && 'ᱚᱟᱤᱩᱮᱳ'.includes(letter);

/** The sounds of a word. A sign for a long vowel is left out, as none of the others shows it. */
function soundsOf(word: string): Sound[] {
  const parts = word.match(/[ᱚ-ᱶ][ᱷ-ᱻᱽ]*ᱼ?/gu) ?? [];
  return parts.map((part, i) => {
    const letter = part[0];
    const isStop = 'ᱵᱫᱡᱜ'.includes(letter) && !/[ᱷᱽ]/u.test(part);
    return {
      letter,
      isBreathed: part.includes('ᱷ'),
      isNasal: /[ᱸᱺ]/u.test(part),
      isOpen: /[ᱹᱺ]/u.test(part),
      isChecked: isStop && i > 0 && (part.endsWith('ᱼ') || !isVowel(parts[i + 1]?.[0])),
    };
  });
}

/** The letters, and those at the end of a syllable. */
const LATIN = inRows(
  'ᱚ ᱛ ᱜ ᱝ ᱞ ᱟ ᱠ ᱡ ᱢ ᱣ ᱤ ᱥ ᱦ ᱧ ᱨ ᱩ ᱪ ᱫ ᱬ ᱭ ᱮ ᱯ ᱰ ᱱ ᱲ ᱳ ᱴ ᱵ ᱶ',
  'o t g ṅ l a k j m w i s h ń r u c d ṇ y e p ḍ n ṛ o ṭ b w̃',
);
const CHECKED_LATIN = inRows('ᱵ ᱫ ᱡ ᱜ', 'p’ t’ c’ k’');

/** One word in Latin letters. */
const inLetters = (word: string): string =>
  soundsOf(word)
    .map(({ letter, isBreathed, isNasal, isOpen, isChecked }) => {
      if (isChecked) return signFor(letter, CHECKED_LATIN);
      const openMark = letter === 'ᱟ' ? '\u0323' : '\u0331';
      return signFor(letter, LATIN) + (isBreathed ? 'h' : '') + (isOpen ? openMark : '') + (isNasal ? '\u0303' : '');
    })
    .join('')
    .normalize('NFC');

/** A Santali text in Latin letters, with capitals where the English one has them. */
export function inLatin(text: string, english = ''): string {
  const capital = capitalsOf(text.replaceAll('᱾', '.'), english, '[ᱚ-ᱽ]');
  return digits(text.replace(WORD, (word, at: number) => capital(inLetters(word), at)));
}

/** The vowels as letters of their own and as signs on a consonant. The vowel of ᱚ is the one no sign shows. */
interface Vowels {
  letters: ReadonlyMap<string, string>;
  signs: ReadonlyMap<string, string>;
}

/** The signs of a script with spaces between them, in the order of the sounds below. */
interface Rows {
  consonants: string;
  /** consonants with an h */
  breathed: string;
  /** b, d, j and g at the end of a syllable */
  checked: string;
  /** vowels by themselves, and behind a consonant */
  letters: string;
  signs: string;
  /** what takes the vowel away, the nasal dot, and the dot of an open vowel if there is one */
  marks: string;
}

/** A script of India: a consonant has a vowel of its own, which other signs replace and one takes away. */
class NeighborScript {
  private readonly consonants: ReadonlyMap<string, string>;
  private readonly breathed: ReadonlyMap<string, string>;
  private readonly checked: ReadonlyMap<string, string>;
  private readonly vowels: Vowels;
  private readonly marks: { silent: string; nasal: string; open: string };

  constructor(rows: Rows) {
    this.consonants = inRows('ᱛ ᱜ ᱝ ᱞ ᱠ ᱡ ᱢ ᱣ ᱥ ᱦ ᱧ ᱨ ᱪ ᱫ ᱬ ᱭ ᱯ ᱰ ᱱ ᱲ ᱴ ᱵ ᱶ', rows.consonants);
    this.breathed = inRows('ᱠ ᱜ ᱪ ᱡ ᱴ ᱰ ᱛ ᱫ ᱯ ᱵ ᱲ', rows.breathed);
    this.checked = inRows('ᱜ ᱡ ᱫ ᱵ', rows.checked);
    this.vowels = {
      letters: inRows('ᱚ ᱟ ᱤ ᱩ ᱮ ᱳ', rows.letters),
      signs: inRows('ᱟ ᱤ ᱩ ᱮ ᱳ', rows.signs).set('ᱚ', ''),
    };
    const [silent, nasal, open = ''] = rows.marks.split(' ');
    this.marks = { silent, nasal, open };
  }

  /** A Santali text in this script, still with full stops. */
  spell(text: string): string {
    return digits(text.replace(WORD, (word) => this.word(soundsOf(word))));
  }

  /** One word by its sounds. */
  private word(sounds: readonly Sound[]): string {
    return sounds.map((sound, i) => this.sound(sound, sounds[i - 1], sounds[i + 1])).join('');
  }

  /** One sound, by the ones beside it. */
  private sound(sound: Sound, before?: Sound, next?: Sound): string {
    const { letter, isBreathed, isNasal, isOpen, isChecked } = sound;
    if (isVowel(letter)) {
      const isSign = before && !isVowel(before.letter) && !before.isChecked;
      const vowel = signFor(letter, isSign ? this.vowels.signs : this.vowels.letters);
      return vowel + (isOpen ? this.marks.open : '') + (isNasal ? this.marks.nasal : '');
    }
    if (isChecked) return signFor(letter, this.checked);
    const known = isBreathed ? this.breathed.get(letter) : undefined;
    const consonant =
      known ?? signFor(letter, this.consonants) + (isBreathed ? this.marks.silent + signFor('ᱦ', this.consonants) : '');
    // at the end of a word everybody knows that no vowel follows
    return consonant + (next && !isVowel(next.letter) ? this.marks.silent : '');
  }
}

const DEVANAGARI = new NeighborScript({
  consonants: 'त ग ङ ल क ज म व स ह ञ र च द ण य प ड न ड़ ट ब वँ',
  breathed: 'ख घ छ झ ठ ढ थ ध फ भ ढ़',
  checked: 'क् च् त् प्',
  letters: 'अ आ इ उ ए ओ',
  signs: 'ा ि ु े ो',
  marks: '् ँ ़',
});
const BENGALI = new NeighborScript({
  consonants: 'ত গ ঙ ল ক জ ম ওয় স হ ঞ র চ দ ণ য় প ড ন ড় ট ব ওঁ',
  breathed: 'খ ঘ ছ ঝ ঠ ঢ থ ধ ফ ভ ঢ়',
  checked: 'ঃ চ্ ৎ প্',
  letters: 'অ আ ই উ এ ও',
  signs: 'া ি ু ে ো',
  marks: '্ ঁ',
});
const ODIA = new NeighborScript({
  consonants: 'ତ ଗ ଙ ଲ କ ଜ ମ ୱ ସ ହ ଞ ର ଚ ଦ ଣ ୟ ପ ଡ ନ ଡ଼ ଟ ବ ୱଁ',
  breathed: 'ଖ ଘ ଛ ଝ ଠ ଢ ଥ ଧ ଫ ଭ ଢ଼',
  checked: 'କ୍ ଚ୍ ତ୍ ପ୍',
  letters: 'ଅ ଆ ଇ ଉ ଏ ଓ',
  signs: 'ା ି ୁ େ ୋ',
  marks: '୍ ଁ',
});

// Each of these spells a Santali text in the letters of a neighbor.
export const inDevanagari = (text: string): string => DEVANAGARI.spell(text).replace(FULL_STOP, '।');
export const inBengali = (text: string): string => BENGALI.spell(text).replace(FULL_STOP, '।');
export const inOdia = (text: string): string => ODIA.spell(text).replace(FULL_STOP, '।');
