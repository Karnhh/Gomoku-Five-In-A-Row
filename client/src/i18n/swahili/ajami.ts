// Swahili in Arabic letters, in which its poems and letters were written for centuries before the schools took up Latin
// ones. Scribes had their own ways; this is the full spelling that Yahya Ali Omar of Mombasa put in order: signs for e
// and o besides those of Arabic, letters for p, v, g and ch, and a long letter in the syllable that is stressed.
import { inRows, signFor } from '../letterTable.ts';
import { turned } from '../rightToLeft.ts';
import { applied, type Rules } from '../rules.ts';
import { spelledWords } from '../spelledWords.ts';

const CONSONANTS = inRows(
  'b p t ṯ j č ḵ d ḏ r z s š g ɣ f v k l m n h w y ŋ',
  'ب پ ت ث ج چ خ د ذ ر ز س ش ڠ غ ف ڤ ك ل م ن ه و ي نݝ',
);
/** The mark of a vowel, and the letter behind it where the syllable is stressed. */
const MARKS = inRows('a e i o u', 'َ ٖ ِ ٗ ُ');
const LONG = inRows('a e i o u', 'ا ي ي و و');
/** What carries a vowel without a consonant: at the start of a word, and behind another vowel. */
const FIRST = inRows('a e i o u', 'أ إ إ أ أ');
const INSIDE = inRows('a e i o u', 'أ ئ ئ ؤ ؤ');
/** The mark of a consonant without a vowel. */
const SILENT = 'ْ';

/** How words from English are said. */
// prettier-ignore
const SAID: Record<string, string> = {
  minimax: 'minimaksi', negamax: 'negamaksi', neural: 'nyuro', symbolic: 'simboliki', paranoid: 'paranoidi',
  neuro: 'nyuro', schema: 'skima', quiescence: 'kwiesensi', utility: 'yutiliti', thai: 'tai', sue: 'su',
  logic: 'lojiki', camera: 'kamera', tic: 'tiki', tac: 'taki', toe: 'to',
  civilité: 'sivilite', shaw: 'sho',
};
/** One letter for each sound. */
const SOUNDS: Rules = [
  [/[\u0300-\u036f]/g, ''],
  [/ng[’']/g, 'ŋ'],
  [/[’']/g, ''],
  [/ch/g, 'č'],
  [/th/g, 'ṯ'],
  [/dh/g, 'ḏ'],
  [/sh/g, 'š'],
  [/kh/g, 'ḵ'],
  [/gh/g, 'ɣ'],
  [/[cq]/g, 'k'],
  [/x/g, 'ks'],
  [/m(?=[bv])/g, 'n'],
];

/** One word. */
function inSigns(word: string): string {
  const latin = word.toLowerCase();
  const sounds = [...applied(SOUNDS, (SAID[latin] ?? latin).normalize('NFD'))];
  const vowels = [...sounds.keys()].filter((at) => MARKS.has(sounds[at]));
  const stressed = vowels.at(-2);
  return sounds
    .map((sound, at) => {
      if (!MARKS.has(sound)) return signFor(sound, CONSONANTS) + (MARKS.has(sounds[at + 1]) ? '' : SILENT);
      const long = at === stressed ? signFor(sound, LONG) : '';
      const isFirst = at === 0;
      if (!isFirst && !MARKS.has(sounds[at - 1])) return signFor(sound, MARKS) + long;
      // no letter carries the hamza behind a long a
      const isBare = sound === 'a' && sounds[at - 1] === 'a' && at - 1 === stressed;
      return (isBare ? 'ء' : signFor(sound, isFirst ? FIRST : INSIDE)) + signFor(sound, MARKS) + long;
    })
    .join('')
    .replaceAll('أَا', 'آ');
}

const spelled = spelledWords("\\w+(?:[’']\\w+)*", inSigns);

/** A Swahili text in Arabic letters. */
export const inAjami = (text: string): string => turned(spelled(text)).normalize('NFC');
