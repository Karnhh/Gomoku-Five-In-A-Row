// Konkani in Roman letters, as Goa has printed it since 1622, in the spelling of the Thomas Stephens
// Konknni Kendr: a is o and ā is a, the letters of the roof of the mouth are double, x is sh, and an m at the end
// makes the vowel before it nasal. New words keep the spelling they have in English.
import { firstLetters, upper } from '../capitals.ts';
import shared from './shared.json' with { type: 'json' };
import type { Syllable } from '../devanagari/syllables.ts';
import { spoken } from './speech.ts';

const CONSONANTS: Record<string, string> = {
  ...{ क: 'k', ख: 'kh', ग: 'g', घ: 'gh', च: 'ch', छ: 'chh', ज: 'z', झ: 'zh', ञ: 'n' },
  ...{ ट: 'tt', ठ: 'tth', ड: 'dd', ढ: 'ddh', ण: 'nn', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n' },
  ...{ प: 'p', फ: 'f', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ऱ: 'r', ल: 'l', व: 'v' },
  ...{ श: 'x', ष: 'x', स: 's', ह: 'h', ळ: 'll' },
};
const VOWELS: Record<string, string> = {
  ...{ '': 'ø', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ru', 'ॅ': 'e', 'े': 'e', 'ै': 'oi' },
  ...{ 'ॉ': 'o', 'ो': 'o', 'ौ': 'ou' },
};

/** Words that Konkani takes from English, and names. Endings follow them: "ब्रावझरांत" is browserant. */
const SHARED = new Map(Object.entries(shared));
const STEM = new RegExp(`^(${[...SHARED.keys()].sort((a, b) => b.length - a.length).join('|')})(?=[ा-ौंॉ]|$)`);
/** Some of them with an ending, and the endings that stand alone behind a name, with their vowel in front. */
const WHOLE: Record<string, string> = {
  ...{ फायली: 'files', फायलीं: 'files', स्लायडी: 'slides', टॅबय: 'taboi', होमोग्राफीन: 'homographyn', क: 'ak', न: 'an' },
};
/** Words that are not spelled like others. */
const OWN: readonly (readonly [RegExp, string])[] = [
  [/^druxtt/, 'dixtt'],
  [/^savun$/, 'savn'],
];

/** A doubled ल is l’l, for ll is ळ; and द्ध is d’dh. */
const cluster = (consonants: string): string =>
  [...consonants.replaceAll('्', '')]
    .reduce((written, letter, i, all) => {
      const sound = CONSONANTS[letter];
      if (letter !== all[i - 1]) return written + sound;
      return /[तदनलळ]/.test(letter) ? `${written}’${sound[0]}` : written.slice(0, -sound.length) + sound[0] + sound;
    }, '')
    .replace(/(?<!d)ddh$/, (written) => (consonants === 'द्ध' ? 'd’dh' : written));

const latin = ({ consonants, vowel, nasal }: Syllable): string =>
  cluster(consonants) + (vowel === null ? '' : VOWELS[vowel]) + (nasal ? '~' : '');

/** What happens where sounds meet. "~" is the nasal dot until its neighbors are known. */
const MEETINGS: readonly (readonly [RegExp, string])[] = [
  [/zn(?=y)/g, 'dn'], // ज्ञ
  [/z(?=~?[iey])/g, 'j'],
  [/(dd|ll|nn)tt(?!h)/g, '$1t'],
  [/dd(?=d)|tt(?=t)/g, '$&’'],
  // y is a vowel behind another one, and an e or i between a consonant and a vowel; "ø" is the a of the letters
  [/(?<=[aeou])(~?)yi?(?![~øo])/g, '$1i'],
  [/(?<=ø)(~?)yi?(?!~?[øo])/g, '$1i'],
  [/(?<=i~?)y(?![aeouø])/g, ''],
  [/(?<=[^aeiouø~])y(?=[ao])/g, 'e'],
  [/(?<=[^aeiouø~])y(?=[eu])/g, 'i'],
  [/~i/g, 'i~'], // खंय
  // "जावन" zaun, "घेवंक" gheunk
  [/(?<=[aeiouø])vø~(?=k$)/g, 'u~'],
  [/(?<=[aeiouø])vøn$/g, 'un'],
  [/ø/g, 'o'],
  [/~$/g, 'm'],
  [/~(?=[pbfnm])/g, 'm'],
  [/~/g, 'n'],
  [/nx/g, 'n’x'],
];

function wordOf(word: string): string {
  if (Object.hasOwn(WHOLE, word)) return WHOLE[word];
  const [stem] = STEM.exec(word) ?? [];
  if (stem) {
    const spelled = SHARED.get(stem)!;
    if (stem === word) return spelled;
    return spelled.replace(/e$/, '') + wordOf(`ह${word.slice(stem.length)}`).slice(1);
  }
  const met = MEETINGS.reduce(
    (written, [sounds, letters]) => written.replace(sounds, letters),
    spoken(word).map(latin).join(''),
  );
  return OWN.reduce((written, [sounds, letters]) => written.replace(sounds, letters), met);
}

/** The words of a text in Devanagari. */
export const WORD = /[ऀ-ॣॱ-ॿ]+/gu;

export function inRomi(text: string, english = ''): string {
  const capitals = new Set([...text.matchAll(firstLetters(english, '[ऀ-ॿ]'))].map(({ index }) => index));
  return text.replace(WORD, (word, at: number) => {
    const written = wordOf(word);
    return capitals.has(at) ? written.replace(/^./, upper) : written;
  });
}
