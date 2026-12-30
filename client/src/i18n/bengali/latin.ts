// Bengali in Latin letters, as it is typed in messages: by ear, with an o for the vowel that no sign shows.
import { PopularLatin } from '../devanagari/popularLatin.ts';
import type { Syllable } from '../devanagari/syllables.ts';
import { applied, type Rules } from '../rules.ts';
import { digitsFrom } from '../signs.ts';
import words from './latin.json' with { type: 'json' };

/** What is not heard as it is written. The letter ৱ stands for a w. */
const HEARD: Rules = [
  [/ঃ(?=([ক-হ]))/g, '$1্'], // দুঃখ dukkho
  [/[ঃঁ]/g, ''],
  [/ৎ/g, 'ত্'],
  [/ওয়(?=[া-ৌ])/g, 'ৱ'], // দেওয়া dewa
  [/অ্যা/g, 'আ'],
  [/র্য/g, 'র্জ'],
  [/(?<![ঀ-৿])জ্ঞ/g, 'গ'],
  [/জ্ঞ/g, 'গ্গ'],
  [/(?<![ঀ-৿])([ক-হ])্ব/g, '$1'], // স্বাগত sagoto
  [/ত্ত্ব/g, 'ত্ত'],
  [/(?<=[^্ঙম])([কতটথদধশষস])্ব/g, '$1্$1'], // বিশ্ব bishsho
  [/(?<![ঀ-৿])ব্য(?![া-ৌ])/g, 'ব্যা'], // ব্যবস্থা byabostha
  [/্য/g, '্য়'], // behind another consonant it is a y
  [/ং/g, 'ঙ্'],
  [/(?<=[ঀ-৿]{2}[ক-হ])ই(?![ঀ-৿])/g, 'ি'], // এখনই ekhoni
  [/(?<=[ক-হ]়?)ও(?![ঀ-৿])/g, 'ো'], // আরও aro
];
/** Unicode gives a letter the same place in both blocks. */
const BLOCK = 0x80;
const digits = digitsFrom('০');
const inDevanagari = (text: string): string =>
  applied(HEARD, digits(text.normalize('NFC')))
    .replace(/[ঁ-ৣ]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - BLOCK))
    .replaceAll('ৱ', 'ऱ');

/** What happens where sounds meet. */
const MEETINGS: Rules = [
  [/kkh?sh/g, 'kkh'],
  [/ksh/g, 'kkh'], // ক্ষ
  [/^kkh/g, 'kh'],
  [/(?<=[aeiou])([bcdfgjklmnpstz])(h?)y(?=[aeiou])/g, '$1$1$2'], // জন্য jonno
  [/ngg/g, 'ng'],
  [/ngk/g, 'nk'],
  [/chch/g, 'cch'],
];

/** The vowel that is not written is heard before the endings of a noun, but not before those of a verb. */
const isHeard = ({ consonants, vowel }: Syllable, after?: Syllable): boolean =>
  consonants === 'ह' ||
  (vowel === 'े' && !/^[लतबछचदक]$/.test(consonants)) || // বছরে bochore, করলে korle
  (vowel === 'ा' && /^[तन]$/.test(consonants) && after?.vowel !== 'े'); // গভীরতা gobhirota, তুলনা tulona

/** At the end of a word it is heard behind joined consonants, and in endings such as -ito and -iyo. */
const isLastHeard = ({ consonants }: Syllable, before: Syllable): boolean =>
  /्|ह|ढ़/.test(consonants) ||
  (consonants === 'त' && before.vowel === 'ि') ||
  (consonants === 'य़' && /^[िी]$/.test(before.vowel ?? ''));

const speller = new PopularLatin({
  read: inDevanagari,
  words,
  sounds: { य: 'j', व: 'b', फ: 'f', छ: 'ch', ङ: 'ng', ऱ: 'w' },
  dotted: { य: 'y', र: 'w' },
  vowels: { '': 'o', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ै': 'oi', 'ौ': 'ou' },
  meetings: MEETINGS,
  isHeard,
  isLastHeard,
});

/** A Bengali text in Latin letters, with capitals where the English one has them. */
export const inLatin = (text: string, english = ''): string => speller.spell(text, english);
