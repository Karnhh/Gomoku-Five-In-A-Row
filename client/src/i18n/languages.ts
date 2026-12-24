// The site's languages, which one to start in, and where the choice is saved. To add a language, see
// locales/README.md.
import { searchKey } from './lai-sue-thai/spelling.ts';

/** One entry in the language menu. */
export interface Language {
  /** BCP 47 tag; a language written in two scripts gets one entry per script (pa-Guru, pa-Arab). */
  code: string;
  /** Its name in the language itself, so its readers can find it whatever the page is in. */
  name: string;
  /** What small screens show instead of the start of the code. */
  short?: string;
  /** Its name in the page's language, for one that browsers have no name for. */
  meaning?: string;
  /** Its name in other languages, before what the browser says: Chrome lacks many small languages. */
  names?: Partial<Record<string, string>>;
  /** A language that writes numbers the same way, for browsers that do not know this one. */
  numbersLike?: string;
  /** A language with the same plural forms, if browsers have no plural rules for this one. */
  pluralsLike?: string;
  /** Still being translated: shown on local and dev sites only. */
  draft?: boolean;
}

/** Every language with a folder in locales/. */
export const allLanguages = [
  { code: 'th', name: 'ไทย', names: { 'th-x-laisue': 'คำ\u200bไท\u200bใหม่' } },
  {
    code: 'th-x-laisue', // the script of the Sukhothai age, which has no code of its own
    name: 'ลาย\u200bสื\u200bไท',
    short: 'LST',
    names: {
      th: 'ลายสือไท (สุโขทัย)',
      'th-x-laisue': 'ลาย\u200bสื\u200bไท',
      en: 'Lai Sue Thai (Sukhothai)',
      de: 'Lai Sue Thai (Sukhothai)',
      sv: 'lai sue thai (Sukhothai)',
      pl: 'lai sue thai (Sukhothai)',
      fa: 'لای سو تای (سوکوتای)',
      ka: 'ლაი სიე ტაი (სუკოთაი)',
      ja: 'ラーイスータイ（スコータイ文字）',
      yue: '素可泰古泰文',
    },
    numbersLike: 'th-u-nu-thai',
    pluralsLike: 'th',
  },
  { code: 'en-US', name: 'English (US)', names: { 'th-x-laisue': 'องงก\u0e3aริด อเมริกา' } },
  { code: 'en-GB', name: 'English (UK)', names: { 'th-x-laisue': 'องงก\u0e3aริด บ\u0e3aริเตน' } },
  { code: 'de', name: 'Deutsch', names: { 'th-x-laisue': 'เยอรมนน' } },
  { code: 'sv', name: 'Svenska', names: { 'th-x-laisue': 'สวีเดน' } },
  { code: 'pl', name: 'Polski', names: { 'th-x-laisue': 'โปแลน' } },
  {
    code: 'fur',
    name: 'Furlan',
    names: {
      th: 'ฟรูลี',
      'th-x-laisue': 'ฟ\u0e3aรูลี',
      en: 'Friulian',
      de: 'Friaulisch',
      sv: 'friuliska',
      pl: 'friulski',
      fa: 'فریولیایی',
      ka: 'ფრიულური',
      ja: 'フリウリ語',
      yue: '弗留利文',
    },
    numbersLike: 'it',
  },
  {
    code: 'hrx', // Wiesemann's spelling, written as it sounds
    name: 'Hunsrik',
    names: {
      th: 'ฮุนสริก ตามเสียง',
      'th-x-laisue': 'หุนส\u0e3aริก ตาม\u200bสยง',
      en: 'Hunsrik, phonetic',
      de: 'Hunsrückisch, lautnah',
      fa: 'هونسریکی، آوایی',
      ja: 'フンスリック語・表音式',
      sv: 'hunsrik, ljudenlig',
      yue: '洪斯呂克文，拼音式',
      pl: 'hunsrik, zapis fonetyczny',
      ka: 'ჰუნსრიკული, ფონეტიკური',
    },
    numbersLike: 'pt',
    pluralsLike: 'de',
  },
  {
    code: 'hrx-x-boll', // Boll's spelling; the registry has no variant of hrx, so the tag is a private one
    name: 'Hunsrickisch',
    names: {
      th: 'ฮุนสริก แบบเยอรมัน',
      'th-x-laisue': 'หุนส\u0e3aริก แบบ\u200bเยอรมนน',
      en: 'Hunsrik, German style',
      de: 'Hunsrückisch, deutschnah',
      fa: 'هونسریکی، به سبک آلمانی',
      ja: 'フンスリック語・ドイツ語式',
      sv: 'hunsrik, tyskliknande',
      yue: '洪斯呂克文，德文式',
      pl: 'hunsrik, zapis niemiecki',
      ka: 'ჰუნსრიკული, გერმანული',
    },
    numbersLike: 'pt',
    pluralsLike: 'de',
  },
  { code: 'fa', name: 'فارسی', names: { 'th-x-laisue': 'เปอชียย' } },
  { code: 'ka', name: 'ქართული', names: { 'th-x-laisue': 'จอจียย' }, numbersLike: 'pl' }, // 85 821,5; Chrome does not know it
  {
    code: 'bci',
    name: 'Wawle',
    names: {
      th: 'เบาเล',
      'th-x-laisue': 'เบาเล',
      en: 'Baoulé',
      de: 'Baule',
      pl: 'baule',
      fa: 'بائوله',
      ka: 'ბაულე',
      ja: 'バウレ語',
      sv: 'baule',
      yue: '鮑勒文',
    },
    numbersLike: 'fr',
    pluralsLike: 'id', // one form: a word after the noun shows the number
  },
  {
    code: 'ss',
    name: 'siSwati',
    names: {
      th: 'สวาติ',
      'th-x-laisue': 'สวาตี',
      en: 'Swati',
      de: 'Swazi',
      sv: 'swazi',
      pl: 'suazi',
      fa: 'سوازیایی',
      ka: 'სუატი',
      ja: 'スワジ語',
      yue: '史瓦濟文',
    },
    numbersLike: 'af', // 1 234,5
  },
  { code: 'yue', name: '廣東話', names: { 'th-x-laisue': 'กวางตุ้ง' } },
  { code: 'ja', name: '日本語', names: { 'th-x-laisue': 'ญี่ปุ่น' } },
  {
    code: 'ty',
    name: 'Reo Tahiti',
    names: {
      th: 'ตาฮิตี',
      'th-x-laisue': 'ตาหิตี',
      en: 'Tahitian',
      de: 'Tahitisch',
      sv: 'tahitiska',
      pl: 'tahitański',
      fa: 'تاهیتیایی',
      ka: 'ტაიტური',
      ja: 'タヒチ語',
      yue: '大溪地文',
    },
    numbersLike: 'fr',
    pluralsLike: 'id', // one form: a word before the noun shows the number
  },
  { code: 'egy-Egyp', name: '𓂋𓏤𓈖𓆎𓅓𓏏𓊖' },
  {
    code: 'sux-Xsux',
    name: '𒅴𒂠', // "tongue of the land"
    names: {
      th: 'สุเมเรียน',
      'th-x-laisue': 'สุเมรยน',
      en: 'Sumerian',
      de: 'Sumerisch',
      sv: 'sumeriska',
      pl: 'sumeryjski',
      fur: 'sumeric',
      hrx: 'Sumeerix',
      'hrx-x-boll': 'Sumerisch',
      fa: 'سومری',
      ka: 'შუმერული',
      bci: 'Sumɛli aniɛn',
      ss: 'SiSumeri',
      yue: '蘇美爾文',
      ja: 'シュメール語',
      ty: 'Tumera tahito',
      'egy-Egyp': '𓋴𓅱𓅓𓂋𓈉',
      yua: 'Sumerioil t’aan',
      'yua-Maya': '\ue13b\ue129\ue125\ue103\ue102\ue125 \ue141\ue12d',
      'akk-Xsux': '𒅴𒋗𒈨𒊑',
    },
  },
  {
    code: 'akk-Xsux',
    name: '𒀝𒅗𒁺𒌑',
    names: {
      th: 'อัคคาเดียน',
      'th-x-laisue': 'อกกคาดยน',
      en: 'Akkadian',
      de: 'Akkadisch',
      sv: 'akkadiska',
      pl: 'akadyjski',
      fur: 'acadic',
      hrx: 'Akaatix',
      'hrx-x-boll': 'Akkadisch',
      fa: 'اکدی',
      ka: 'აქადური',
      bci: 'Akadi aniɛn',
      ss: 'SiAkhadi',
      yue: '阿卡德文',
      ja: 'アッカド語',
      ty: '’Atati tahito',
      'egy-Egyp': '𓄿𓎡𓂧𓈉',
      yua: 'Akadioil t’aan',
      'yua-Maya': '\ue100\ue119\ue13e\ue103\ue102\ue125 \ue141\ue12d',
      'sux-Xsux': '𒅴𒌵',
    },
  },
  {
    code: 'yua',
    name: 'Maayat’aan',
    names: {
      th: 'มายา (ยูกาตัน)',
      'th-x-laisue': 'มายา',
      en: 'Yucatec Maya',
      de: 'Yukatekisches Maya',
      sv: 'yukatekisk maya',
      pl: 'maja jukatecki',
      fa: 'مایایی یوکاتان',
      ka: 'იუკატეკური მაია',
      yue: '猶加敦瑪雅文',
      ja: 'マヤ語（ユカテコ）',
    },
    numbersLike: 'es-MX', // 1,234.5
    pluralsLike: 'id', // one form: a word after the number shows what is counted
  },
  {
    code: 'yua-Maya', // the same language in the signs of the ancient cities, which Unicode still lacks
    name: '\ue128\ue15a\ue141\ue12d', // ma-ya-t’a-na
    short: 'MAYA',
    names: {
      th: 'มายา (อักษรมายา)',
      'th-x-laisue': 'มายา แบบ\u200bเก่า',
      en: 'Maya glyphs',
      de: 'Maya-Schrift',
      sv: 'mayaskrift',
      pl: 'pismo Majów',
      fur: 'glifs maya',
      hrx: 'Maya-tsaychen',
      'hrx-x-boll': 'Maya-Zeiche',
      fa: 'خط مایا',
      ka: 'მაიას დამწერლობა',
      bci: 'Maya klɛlɛ laa',
      ss: 'Umbhalo wemaMaya',
      yue: '瑪雅文字',
      ja: 'マヤ文字',
      ty: 'Pāpa’i maya tahito',
      'egy-Egyp': '𓅓𓄿𓇋𓇋𓄿𓈉',
      'sux-Xsux': '𒅴𒈠𒅀',
      'akk-Xsux': '𒅴𒈠𒅀',
      yua: 'Úuchben ts’íib',
      'yua-Maya': '\ue128\ue15a\ue141\ue12d',
    },
    pluralsLike: 'id',
  },
] as const satisfies readonly Language[];

export type Lang = (typeof allLanguages)[number]['code'];

/** Set by vite.config.ts; absent in the tests, which see the live site's languages. */
declare const __DRAFT_LANGUAGES__: boolean | undefined;
const showDrafts = typeof __DRAFT_LANGUAGES__ !== 'undefined' && __DRAFT_LANGUAGES__;

/** What the menu offers, in this order. */
export const languages: readonly (Language & { code: Lang })[] = allLanguages.filter(
  (l) => showDrafts || !('draft' in l),
);

/** The localStorage key that remembers the chosen language. */
export const LANG_STORAGE_KEY = 'gomoku-handbook-lang';

/** The countries that spell the American way; the rest of the English-speaking world is closer to British. */
const AMERICAN = ['US', 'PH', 'PR'];

/** The site's language for a tag such as "de-AT", or "en", which older visits saved. Undefined if there is none. */
export function suited(tag: string): Lang | undefined {
  try {
    // Whole subtags: "fil" (Filipino) must not start in "fi" (Finnish).
    const { language, region = 'US' } = new Intl.Locale(tag).maximize();
    const code = language === 'en' ? (AMERICAN.includes(region) ? 'en-US' : 'en-GB') : language;
    return languages.find((l) => l.code === code && !l.draft)?.code;
  } catch {
    return undefined; // not a language tag
  }
}

/** The language to start in: the one chosen on an earlier visit, else the browser's, else English. */
export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    const known = languages.find((l) => l.code === saved)?.code ?? (saved && suited(saved));
    if (known) return known;
  } catch {
    /* storage unavailable */
  }
  return suited(typeof navigator !== 'undefined' ? navigator.language : 'th') ?? 'en-US';
}

/** Scripts written from right to left, living and ancient (ISO 15924). */
const RIGHT_TO_LEFT =
  'Adlm Arab Armi Avst Chrs Cprt Elym Gara Hatr Hebr Hung Khar Lydi Mand Mani Mend Merc Mero Narb Nbat Nkoo Orkh Ougr Palm Phli Phlp Phnx Prti Rohg Samr Sarb Sidt Sogd Sogo Syrc Thaa Yezi';

/** Which way a language reads. The script decides, not the language: pa-Guru and pa-Arab differ. */
export function direction(code: string): 'ltr' | 'rtl' {
  const { script } = new Intl.Locale(code).maximize();
  return script && RIGHT_TO_LEFT.includes(script) ? 'rtl' : 'ltr';
}

const entry = (code: string) => (allLanguages as readonly Language[]).find((l) => l.code === code);

/** What a language is called in another one: languageName('en', 'th') is "อังกฤษ". Undefined if unknown. */
export function languageName(code: string, inLang: string): string | undefined {
  const names = entry(code)?.names;
  const ours = names?.[inLang] ?? names?.[inLang.split('-')[0]];
  if (ours) return ours;
  try {
    // Asked in a language it does not know, a browser would answer in its own.
    if (Intl.DisplayNames.supportedLocalesOf(inLang).length) {
      const name = new Intl.DisplayNames([inLang], { type: 'language', fallback: 'none' }).of(code);
      if (name) return name;
    }
  } catch {
    /* not a language tag */
  }
  return undefined;
}

/**
 * What to give Intl for a language: it takes the first one the browser knows. With the language alone,
 * a browser that lacks it would use the visitor's own, and write Arabic digits on a Friulian page.
 */
export const numberLocales = (code: string): string[] => {
  const like = entry(code)?.numbersLike ?? 'en';
  // Browsers take th-x-laisue for Thai and would write 0–9, so its own choice of digits goes first.
  return like.startsWith(code.split('-x-')[0] + '-') ? [like, 'en'] : [code, like, 'en'];
};
/** The same for plural rules. */
export const pluralLocales = (code: string): string[] => [code, entry(code)?.pluralsLike ?? 'en', 'en'];

/** Ignores case and accents, so "turkce" finds Türkçe. Thai and Indic vowel signs are kept. */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * The languages that match what was typed: a code, the language's own name, or its name in any of
 * `readers` (the page's language, the browser's, English). Names starting with it come first.
 */
export function searchLanguages<T extends Language>(list: readonly T[], typed: string, readers: string[]): T[] {
  const query = plain(typed);
  if (!query) return [...list];
  const oldQuery = searchKey(query); // either spelling of Thai finds a name in the other
  const rank = (l: T) => {
    if (plain(l.code) === query) return 0;
    const names = [l.name, l.meaning ?? '', ...readers.map((r) => languageName(l.code, r) ?? '')].map(plain);
    if (names.some((n) => n.startsWith(query) || searchKey(n).startsWith(oldQuery))) return 1;
    return names.some((n) => n.includes(query) || searchKey(n).includes(oldQuery)) ? 2 : 3;
  };
  return list
    .map((l) => ({ l, r: rank(l) }))
    .filter(({ r }) => r < 3)
    .sort((a, b) => a.r - b.r)
    .map(({ l }) => l);
}
