// How the words of Bikol and Kapampangan are heard, for the scripts that write them by syllables. Both languages have
// words from Spanish and English.
import { applied, type Rules } from '../rules.ts';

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
const SOUNDS: Rules = [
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

/** The sounds of a word, one letter each: ng is ŋ. */
export const heardIn = (word: string): string => applied(SOUNDS, SAID[word.toLowerCase()] ?? word.toLowerCase());
