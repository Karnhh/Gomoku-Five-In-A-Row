// Tumbuka in the script that Nolence Mwangwego made for the languages of Malawi and published in 1997. A letter is a
// syllable with an a; other vowels change its foot, and small signs before, above or below it add consonants. The
// rules are those of the proposal to encode it (Unicode L2/26-029).
import { signFor } from '../letterTable.ts';
import { FORMULAS, MARKS, changedAround } from '../markup.ts';

/** The first place of the script, and how far behind it the vowels and the signs begin. */
const START = 0x16e00;
const FEET = 0x20;
const FIRST_SIGN = 0x24;
const VOWELS = ['a', 'e', 'i', 'o', 'u'];
/** In the order of Unicode. */
const LETTERS = [
  ...['', 'b', 'c', 'd', 'f', 'g', 'gh', 'h', 'j', 'zh', 'k', 'l', 'm', 'n', 'ny', 'p', 'r', 's', 'sh', 't', 'ts'],
  ...['ps', 'v', 'w', 'y', 'z', 'dz'],
];
const CONSONANTS = new Map(LETTERS.map((sound, i) => [sound, String.fromCodePoint(START + i)]));
/** The feet of the other vowels. */
const SIRI = new Map(VOWELS.slice(1).map((vowel, i) => [vowel, String.fromCodePoint(START + FEET + i)]));

/** The signs in front of a letter. Two or more of them make one sign with a place of its own. */
const SIGNS = new Map(
  [
    ...['myu', 'mi', 'ni', 'hi', 'waya', '', 'sisa', '', '', '', '', ''],
    ...['myu ni', 'myu hi', 'myu waya', 'mi hi', 'mi waya', 'ni hi', 'ni waya', 'hi waya', 'sisa ni', '', 'myu ni hi'],
    ...['myu hi waya', 'mi hi waya', 'ni hi waya', 'sisa ni hi', 'myu ni hi waya'],
  ]
    .map((name, i): [string, string] => [name, String.fromCodePoint(START + FIRST_SIGN + i)])
    .filter(([name]) => name),
);
/** The signs above and below: a y after the consonant, and the soft b of "ŵanthu". */
const [BELOW, PEWA] = [0x29, 0x2d].map((at) => String.fromCodePoint(START + at));

/** A syllable: s or z before another consonant, m, n, the consonant, its breath, a w, a y, and the vowel. */
const SYLLABLE =
  /([sz](?=[gk]))?(m(?=[^aeiouyw]))?(n(?=[^aeiouyw]))?(ny|gh|sh|zh|ts|ps|dz|[bcdfghjklmnprstvwyzŵ])?(h)?(w)?(y)?([aeiou])/y;

/** One syllable from its parts. */
function syllable(parts: RegExpExecArray): string {
  const [, sisa, lips, nose, consonant = '', breath, rounded, glide, vowel] = parts;
  const isLabial = /^[bp]/.test(consonant);
  const names = [sisa && 'sisa', lips && (isLabial ? 'mi' : 'myu'), nose && 'ni', breath && 'hi', rounded && 'waya'];
  const sign = names.filter(Boolean).join(' ');
  if (sign && !SIGNS.has(sign)) throw new Error(`No sign for ${sign}`);
  const isSoftB = consonant === 'ŵ';
  const base = signFor(isSoftB ? 'b' : consonant, CONSONANTS);
  return (SIGNS.get(sign) ?? '') + base + (SIRI.get(vowel) ?? '') + (isSoftB ? PEWA : '') + (glide ? BELOW : '');
}

/** Terms as Tumbuka would say them: every syllable of the script ends in a vowel. */
// prettier-ignore
const SAID: Record<string, string> = {
  minimax: 'minimakisi', negamax: 'negamakisi', orenji: 'olenji', sek: 'se', tic: 'tiki', tac: 'taki', toe: 'to',
  songkran: 'songikilani', halloween: 'halowini', loy: 'loyi', krathong: 'kilatoni',
  thailand: 'tayilandi', homography: 'homogilafi', symbolic: 'simboliki', neural: 'nyulo', chess: 'chesi',
  paranoid: 'palanoyidi', odd: 'odi', even: 'iveni', draft: 'dalafuti', logic: 'lojiki', slides: 'silayidi',
  hieroglyphs: 'hayilogilifi', lai: 'layi', sue: 'su', thai: 'tayi', ram: 'lamu', khamhaeng: 'kamahengi',
  ushabti: 'ushabuti', notebook: 'notibuku', search: 'seci', quiescence: 'kwiyesensi',
};

/** What stays in Latin letters: the marks of a message, formulas, abbreviations, and names of products and files. */
const KEPT = new RegExp(
  `${MARKS.source}|${FORMULAS.source}|\\b(?!KU)\\p{Lu}[\\p{Lu}\\d]*\\b(?!['’])|flash-lite|JSON schema|Web Worker|Logic-LM|Wi-Fi|\\b(?:Gomoku|Google|Gemini|Safari|iPhone|iPad|Apple Pencil|Apple|Mac|Continuity Camera|Desk View|Bluetooth|Enter|Space|Control|Vercel|Fontsource|TypeScript|Allis|Eval|px|ms)\\b`,
  'gu',
);
const WORD = /[\p{L}'’]+/gu;

/** One word, or the word itself if it cannot be read. */
function wordOf(word: string): string {
  const said = SAID[word.toLowerCase()] ?? word.toLowerCase();
  const sounds = said.replace(/['’]/g, '').replace(/ngh(?=[^aeiou])/g, 'ng');
  let written = '';
  SYLLABLE.lastIndex = 0;
  while (SYLLABLE.lastIndex < sounds.length) {
    const parts = SYLLABLE.exec(sounds);
    if (!parts) return word; // not a word of Tumbuka
    written += syllable(parts);
  }
  return written;
}

/** A Tumbuka text in Mwangwego. Words that cannot be read in Tumbuka stay as they are. */
export const inMwangwego = (text: string): string => changedAround(KEPT, text, (part) => part.replace(WORD, wordOf));
