// Bikol in Basahan, the syllables in which the region wrote before Latin letters and here and there until the 19th
// century. A letter is a syllable with an a; a dot above makes it i or e, a dot below u or o, and a cross takes the vowel
// away. Unlike its Tagalog sister it has a letter for r. Unicode has one place for all of them.
import { pointedWith } from '../pointed.ts';
import { spelledWords } from '../spelledWords.ts';

const LETTERS: Record<string, string> = {
  ...{ k: 'ᜃ', g: 'ᜄ', ŋ: 'ᜅ', t: 'ᜆ', d: 'ᜇ', n: 'ᜈ', p: 'ᜉ', b: 'ᜊ', m: 'ᜋ', y: 'ᜌ', r: 'ᜍ', l: 'ᜎ', w: 'ᜏ' },
  ...{ s: 'ᜐ', h: 'ᜑ' },
};
/** A vowel by itself, and behind a consonant. */
const VOWELS: Record<string, readonly [alone: string, sign: string]> = {
  ...{ a: ['ᜀ', ''], i: ['ᜁ', 'ᜒ'], e: ['ᜁ', 'ᜒ'], u: ['ᜂ', 'ᜓ'], o: ['ᜂ', 'ᜓ'] },
};
const WITHOUT_VOWEL = '᜔';

/** Words that are not said as they are written. */
const SAID: Record<string, string> = {
  ...{
    mga: 'manga',
    online: 'onlayn',
    browser: 'brawser',
    link: 'lingk',
    file: 'payl',
    slide: 'islayd',
    slides: 'islayds',
  },
  ...{
    site: 'sayt',
    website: 'websayt',
    code: 'kod',
    mouse: 'maws',
    zoom: 'sum',
    chess: 'tses',
    screenshot: 'iskrinsyat',
  },
  ...{
    screen: 'iskrin',
    paste: 'peyst',
    click: 'klik',
    pinaste: 'pineyst',
    key: 'ki',
    keyboard: 'kibord',
    software: 'saptwer',
    font: 'pont',
  },
  ...{
    copyright: 'kopirayt',
    notebook: 'notbuk',
    address: 'adres',
    account: 'akawnt',
    horizon: 'horisón',
    ushabti: 'usabti',
  },
  ...{ halloween: 'halowin', krathong: 'kratong', hieroglyph: 'hiroglip', sharpness: 'syarpnes', contrast: 'kontras' },
  ...{
    database: 'databeys',
    valentin: 'balentin',
    san: 'san',
    thai: 'tay',
    thailand: 'taylan',
    typescript: 'taypskrip',
  },
};
/** Letters that Bikol has from Spanish and English, and two letters for one sound. */
const SOUNDS: readonly (readonly [RegExp, string])[] = [
  [/[áàâ]/g, 'a'],
  [/[éèê]/g, 'e'],
  [/[íìî]/g, 'i'],
  [/[óòô]/g, 'o'],
  [/[úùû]/g, 'u'],
  [/ng/g, 'ŋ'],
  [/ñ/g, 'ny'],
  [/ch/g, 'ts'],
  [/x/g, 'ks'],
  [/c(?=[ei])|z/g, 's'],
  [/[cq]/g, 'k'],
  [/f/g, 'p'],
  [/v/g, 'b'],
  [/j/g, 'dy'],
];

function syllablesOf(word: string): string {
  const sounds = [...SOUNDS.reduce((said, [letters, sound]) => said.replace(letters, sound), SAID[word] ?? word)];
  return sounds
    .map((sound, i) => {
      const before = sounds[i - 1];
      if (sound in VOWELS) return VOWELS[sound][before in LETTERS ? 1 : 0];
      if (!(sound in LETTERS)) throw new Error(`No Basahan letter for ${sound} in "${word}"`);
      return LETTERS[sound] + (sounds[i + 1] in VOWELS ? '' : WITHOUT_VOWEL);
    })
    .join('');
}

const spelled = spelledWords('\\w+', (word) => syllablesOf(word.toLowerCase()), 'AI|schema');
/** The one stroke for a pause and the two at the end of a sentence are the only marks of the script. */
const pointed = pointedWith({ ',': '᜵', ';': '᜵', '.': '᜶' });
/** "pag-isip" is one word: the letter of the second vowel stands by itself. */
const joined = (text: string): string => text.replace(/(?<=\p{Script=Tagalog})-(?=\p{Script=Tagalog})/gu, '');

/** "I-click" begins with a syllable of its own, not with the letter that names a column of the board. */
const begun = (text: string): string => text.replace(/\bI-(?=\p{L})/gu, 'i-');

export const inBasahan = (text: string): string => pointed(joined(spelled(begun(text))));
