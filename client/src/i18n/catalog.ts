// The site's languages in menu order, without any browser API: the build reads this list too.
// To add one, see ../locales/README.md.

/**
 * What the letters or words of a language ask of the page. The page carries them in <html data-traits>, and the
 * stylesheets go by them, so that no rule has a list of languages.
 */
type Trait =
  /** Shared by letters that touch, join or have a line in common: headings keep the spacing of the font. */
  | 'natural-spacing'
  /** Signs that look like no letters: what stays in letters keeps the font of the site. */
  | 'signs'
  /** Long words may be divided in narrow places, where shared/lineBreaks.ts marks them. */
  | 'divided-words'
  /** Tables in small type on phones, */
  | 'small-tables'
  /** and in smaller type on the narrowest ones, */
  | 'smaller-tables'
  /** or in the smallest, for words that nothing divides. */
  | 'smallest-tables'
  /** Words that nothing divides go on in the next line of a table wherever they are. */
  | 'wrapped-tables'
  /** The names of the four ways to play stand two by two on phones, */
  | 'paired-modes'
  /** only on the narrowest ones, */
  | 'paired-modes-small'
  /** or beside the settings on a phone on its side. */
  | 'paired-modes-beside'
  /** Even there one of them is too long, and takes two lines. */
  | 'wrapped-modes'
  /** Small tabs beside the board on a phone on its side. */
  | 'small-tabs'
  /** Small links in the header on phones, */
  | 'small-menu'
  /** or in windows that are not wide. */
  | 'small-menu-window'
  /** A name of the language that is long for the header in such a window. */
  | 'long-name'
  /** On a phone on its side the code of the language stands for its name. */
  | 'code-for-name'
  /** There the button of the replay on the home page is small, too. */
  | 'small-replay';

/** One entry in the language menu. */
export interface Language {
  /** BCP 47 tag; a language written in two scripts gets one entry per script (pa, pa-Arab). */
  code: string;
  /** Tags that browsers use for the same language. */
  otherTags?: readonly string[];
  /** Its name in the language itself, so its readers can find it whatever the page is in. */
  name: string;
  /** What small screens show instead of the start of the code. */
  short?: string;
  /** What English calls it, if browsers have no good name. Other languages name it in their names.json. */
  english?: string;
  /**
   * The font for signs that many devices cannot draw: its family, and one sign. `line` is the height of a line of
   * text; from it scriptStyles.ts writes the rules of the script, unless a stylesheet of this folder has them.
   */
  font?: { family: string; letter: string; line?: number };
  /** A letter from every file of the site's font that it needs, if the Latin file is not enough. */
  letters?: string;
  /** A language that writes numbers the same way, for browsers that do not know this one. */
  numbersLike?: string;
  /** The language whose plural forms the texts have, if a browser has no rules for this one or different ones. */
  pluralsLike?: string;
  /** What its letters or words ask of the page. */
  traits?: readonly Trait[];
  /** The language whose folder it shows, if only the hand differs: the same letters in another font. */
  texts?: string;
  /** Still being translated: shown on local and dev sites only. */
  draft?: boolean;
}

/** Long words, as in languages that put endings upon endings. */
const LONG_WORDS = ['divided-words', 'small-tables', 'smaller-tables'] as const;
/** Long names for the ways to play. */
const PAIRED_MODES = ['paired-modes', 'paired-modes-beside'] as const;

/** Every language in the menu. Each has a folder in locales/, or names the one it shows. */
export const allLanguages = [
  { code: 'th', name: 'ไทย', letters: 'กa' },
  {
    code: 'th-x-laisue', // the script of the Sukhothai age, which has no code of its own
    name: 'ลาย\u200bสื\u200bไท',
    short: 'LST',
    english: 'Lai Sue Thai (Sukhothai)',
    font: { family: 'Lai Sue Thai', letter: 'ก' },
    numbersLike: 'th-u-nu-thai',
    pluralsLike: 'th',
    traits: ['natural-spacing'],
  },
  {
    code: 'th-Brai',
    name: '⠱⠾⠽',
    short: 'BRL',
    english: 'Thai (braille)',
    font: { family: 'Braille', letter: '⠁', line: 1.8 },
    pluralsLike: 'th',
    traits: [
      'small-tables',
      'smaller-tables',
      'smallest-tables',
      'paired-modes',
      'small-menu',
      'small-menu-window',
      'natural-spacing',
    ],
  },
  { code: 'en-US', name: 'English (US)' },
  { code: 'en-GB', name: 'English (UK)' },
  {
    code: 'en-Brai', // for those who see it and learn it: a screen reader turns the English texts into braille by itself
    name: '⠠⠑⠝⠛⠇⠊⠎⠓',
    short: 'BRL',
    english: 'English (braille)',
    font: { family: 'Braille', letter: '⠁', line: 1.8 },
    pluralsLike: 'en',
    traits: [
      ...LONG_WORDS,
      ...['smallest-tables', 'paired-modes', 'small-menu', 'small-menu-window', 'small-tabs', 'natural-spacing'],
    ],
  },
  {
    code: 'en-Dsrt', // an alphabet made in Utah in the 1850s, by sound
    name: '𐐆𐑍𐑀𐑊𐐮𐑇',
    english: 'English (Deseret alphabet)',
    font: { family: 'Deseret', letter: '𐐀', line: 1.65 },
    numbersLike: 'en-US',
    pluralsLike: 'en',
  },
  { code: 'de', name: 'Deutsch', traits: ['small-tables'] },
  { code: 'nl', name: 'Nederlands' },
  {
    code: 'nl-Latf', // the letters of Dutch books until the 18th century
    name: 'Nederlands',
    short: 'NL',
    english: 'Dutch (blackletter)',
    font: { family: 'Blackletter', letter: 'ſ' },
    traits: ['natural-spacing'],
  },
  { code: 'fr', name: 'Français', traits: ['small-tables'] },
  {
    code: 'fr-Dupl', // the shorthand of Émile Duployé, which writes sounds; taught from 1860 on
    name: '𛰄𛰋𛱤𛰜𛱇',
    short: 'Dupl',
    english: 'French (Duployan shorthand)',
    font: { family: 'Duployan', letter: '𛰂' },
    traits: ['small-tables'],
  },
  {
    code: 'fr-x-civilite', // the handwriting of the 16th century as the type of children's books, used until the 19th
    name: 'Français',
    short: 'Civ',
    english: 'French (Civilité)',
    font: { family: 'Civilite', letter: 'ſ' },
    texts: 'fr',
    traits: ['small-tables', 'natural-spacing'],
  },
  { code: 'es', name: 'Español', traits: ['small-tables', 'paired-modes'] },
  {
    code: 'pt-BR',
    otherTags: ['pt'],
    name: 'Português (Brasil)',
    traits: ['small-tables', 'paired-modes', 'long-name'],
  },
  { code: 'eu', name: 'Euskara', numbersLike: 'de', traits: LONG_WORDS }, // 1.234,5; Chrome does not know it
  {
    code: 'eu-x-irulegi', // the signs of the Hand of Irulegi, 1st century BC; the script has no place in Unicode
    name: 'ｅｕＳｋａｒａ',
    short: 'IRU',
    english: 'Basque (signs of Irulegi)',
    numbersLike: 'de',
    font: { family: 'Irulegi', letter: 'ａ' },
    traits: [...LONG_WORDS, 'natural-spacing'],
  },
  { code: 'gl', name: 'Galego', numbersLike: 'de', traits: ['small-tables', 'smaller-tables', 'paired-modes'] }, // 1.234,5; Chrome does not know it
  { code: 'sv', name: 'Svenska' },
  {
    code: 'no',
    otherTags: ['nb', 'nn'], // who reads Nynorsk reads Bokmål too
    name: 'Norsk (bokmål)',
    english: 'Norwegian (Bokmål)',
  },
  { code: 'fi', name: 'Suomi', traits: [...LONG_WORDS, 'paired-modes'] },
  { code: 'is', name: 'Íslenska', numbersLike: 'de', pluralsLike: 'is', traits: [...LONG_WORDS, 'paired-modes'] }, // 1.234,5
  { code: 'cy', name: 'Cymraeg', letters: 'aŵ', numbersLike: 'en-GB' }, // 1,234.5; Chrome does not know it
  { code: 'pl', name: 'Polski', traits: ['small-tables', 'smaller-tables'] },
  {
    code: 'ltg',
    name: 'Latgalīšu',
    english: 'Latgalian',
    letters: 'aļ',
    numbersLike: 'lv', // 10 000 and 0,45
    pluralsLike: 'id', // one form: the texts name what is counted first, as a label
    traits: [...LONG_WORDS, 'paired-modes'],
  },
  { code: 'sl', name: 'Slovenščina', letters: 'aš', numbersLike: 'de', traits: [...LONG_WORDS, 'paired-modes-small'] }, // 1.234,5; one, two, a few and more
  { code: 'sr', name: 'Српски', traits: LONG_WORDS },
  { code: 'sr-Latn', name: 'Srpski', english: 'Serbian (Latin letters)', traits: LONG_WORDS },
  { code: 'mk', name: 'Македонски', letters: 'aи', numbersLike: 'de', traits: [...LONG_WORDS, 'paired-modes-small'] }, // 1.234,5; Chrome does not know it
  {
    code: 'mk-Glag', // the first letters of the Slavs, at the school of Ohrid
    name: 'Ⰿⰰⰽⰵⰴⱁⱀⱄⰽⰹ',
    english: 'Macedonian (Glagolitic)',
    font: { family: 'Glagolitic', letter: 'Ⰰ', line: 1.7 },
    numbersLike: 'de',
    pluralsLike: 'mk',
    traits: [...LONG_WORDS, 'smallest-tables', 'paired-modes', 'small-menu', 'small-tabs'],
  },
  { code: 'ru', name: 'Русский', letters: 'aи', traits: [...LONG_WORDS, 'paired-modes-small'] },
  {
    code: 'be',
    name: 'Беларуская',
    letters: 'aи',
    numbersLike: 'ru', // 10 000 and 0,45; Chrome does not know it
    traits: [...LONG_WORDS, 'paired-modes-small'],
  },
  {
    code: 'ce', // the spelling of 2020, "йу" and not "ю"
    name: 'Нохчийн',
    english: 'Chechen',
    letters: 'aиӀ',
    numbersLike: 'ru-u-nu-latn', // 10 000 and 0,45, which Safari would write 10,000 and 0.45
    traits: [...LONG_WORDS, 'paired-modes'],
  },
  { code: 'el', name: 'Ελληνικά', font: { family: 'IBM Plex Sans Greek', letter: 'α' }, traits: ['small-tabs'] },
  { code: 'el-Latn', name: 'Ellinika', english: 'Greek (Latin letters)', numbersLike: 'el', traits: LONG_WORDS },
  {
    code: 'el-Cprt', // a sign for every syllable, until the 3rd century BC
    name: '𐠁𐠐𐠛𐠊',
    english: 'Greek (Cypriot syllabary)',
    font: { family: 'Cypriot', letter: '𐠀', line: 1.7 },
    numbersLike: 'el',
    pluralsLike: 'el',
    traits: [...LONG_WORDS],
  },
  { code: 'it', name: 'Italiano' },
  { code: 'fur', name: 'Furlan', english: 'Friulian', numbersLike: 'it' },
  {
    code: 'hrx', // Wiesemann's spelling, written as it sounds
    name: 'Hunsrik',
    english: 'Hunsrik, phonetic',
    numbersLike: 'pt',
    pluralsLike: 'de',
    traits: ['small-tables', 'paired-modes-small', 'paired-modes-beside'],
  },
  {
    code: 'hrx-x-boll', // Boll's spelling; the registry has no variant of hrx, so the tag is a private one
    name: 'Hunsrickisch',
    english: 'Hunsrik, German style',
    numbersLike: 'pt',
    pluralsLike: 'de',
    traits: ['small-tables', 'paired-modes-small', 'paired-modes-beside'],
  },
  {
    code: 'eo',
    name: 'Esperanto',
    letters: 'aŝ',
    numbersLike: 'fr',
    pluralsLike: 'de',
    traits: ['divided-words', 'small-tables', ...PAIRED_MODES],
  }, // 1 234,5
  {
    code: 'eo-Shaw', // the alphabet named after Shaw, as John Wesley Starling arranged it for Esperanto
    name: '𐑧𐑕𐑐𐑧𐑮𐑨𐑵𐑑𐑩',
    english: 'Esperanto (Shavian)',
    font: { family: 'Shavian', letter: '𐑧', line: 1.7 },
    numbersLike: 'fr',
    pluralsLike: 'de',
    traits: ['divided-words', 'small-tables', ...PAIRED_MODES, 'natural-spacing'],
  },
  {
    code: 'udm',
    name: 'Удмурт',
    english: 'Udmurt',
    letters: 'aиӟ',
    numbersLike: 'ru', // 10 000 and 0,45
    pluralsLike: 'id', // one form: a noun after a number stays as it is
  },
  {
    code: 'tr',
    name: 'Türkçe',
    letters: 'aş',
    pluralsLike: 'id', // one form: a noun after a number stays as it is
    traits: [...LONG_WORDS, 'paired-modes-small'],
  },
  {
    code: 'az',
    name: 'Azərbaycanca',
    letters: 'aə',
    numbersLike: 'de-u-nu-latn', // 1.234,5; Chrome says it knows the language, but writes 1,234.5
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'paired-modes-small'],
  },
  {
    code: 'az-Cyrl', // until 1991, and in Dagestan
    name: 'Азәрбајҹанҹа',
    english: 'Azerbaijani (Cyrillic)',
    letters: 'aиә',
    numbersLike: 'de-u-nu-latn',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'paired-modes-small'],
  },
  {
    code: 'az-Arab', // in Iran, where most of its speakers live
    name: 'آذربایجانجا',
    english: 'Azerbaijani (Arabic letters)',
    numbersLike: 'de-u-nu-latn',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'paired-modes-small'],
  },
  {
    code: 'az-Armn', // the songbooks of poets, 18th and 19th centuries
    name: 'Ազարբայջանջա',
    english: 'Azerbaijani (Armenian letters)',
    numbersLike: 'de-u-nu-latn',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'paired-modes', 'small-menu-window', 'long-name'],
  },
  {
    code: 'az-Geor', // poems of Sayat-Nova, 18th century
    name: 'აზერბაჲჯანჯა',
    english: 'Azerbaijani (Georgian letters)',
    numbersLike: 'de-u-nu-latn',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'paired-modes', 'small-menu-window', 'long-name'],
  },
  {
    code: 'ky',
    name: 'Кыргызча',
    letters: 'aиү',
    numbersLike: 'ru', // 10 000 and 0,45
    pluralsLike: 'id', // one form: a noun after a number stays as it is
    traits: [...LONG_WORDS, 'paired-modes-small'],
  },
  {
    code: 'ky-Arab', // in China
    name: 'قىرعىزچا',
    english: 'Kyrgyz (Arabic letters)',
    numbersLike: 'ru-u-nu-latn',
    pluralsLike: 'id',
    traits: ['small-tables', 'smaller-tables', 'smallest-tables'],
  },
  {
    code: 'ky-Orkh', // the stones of the Yenisei, 9th and 10th centuries
    name: '𐰵𐰄𐰻𐰎𐰄𐰕𐰳𐰁',
    english: 'Kyrgyz (Old Turkic letters)',
    font: { family: 'Old Turkic', letter: '𐰀', line: 1.7 },
    numbersLike: 'ru-u-nu-latn',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'smallest-tables', 'natural-spacing'],
  },
  {
    code: 'ar', // with the digits 0–9, as in the texts
    name: 'العربية',
    numbersLike: 'ar-u-nu-latn',
  },
  {
    code: 'ar-Latn', // Arabizi, what people type in chats
    name: '3arabi',
    english: 'Arabic (chat letters)',
    numbersLike: 'ar-Latn-u-nu-latn',
    traits: ['small-tables'],
  },
  {
    code: 'ar-x-kufic', // the oldest Arabic letters, without dots
    name: 'العرٮٮه',
    english: 'Arabic (Kufic)',
    font: { family: 'Kufic', letter: 'ٮ' },
    numbersLike: 'ar-u-nu-latn',
  },
  {
    code: 'ar-Hebr',
    name: 'אלערביה',
    english: 'Judeo-Arabic',
    font: { family: 'Judeo-Arabic', letter: 'א' },
    numbersLike: 'ar-Hebr-u-nu-latn',
  },
  {
    code: 'ar-Syrc',
    name: 'ܐܠܥܪܒܝܗ̈',
    english: 'Arabic (Garshuni)',
    font: { family: 'Garshuni', letter: 'ܐ' },
    numbersLike: 'ar-Syrc-u-nu-latn',
  },
  {
    code: 'ar-Samr',
    name: 'ࠀࠋࠏࠓࠁࠉࠄ',
    english: 'Arabic (Samaritan)',
    font: { family: 'Samaritan', letter: 'ࠀ' },
    numbersLike: 'ar-Samr-u-nu-latn',
    traits: ['paired-modes-small'],
  },
  {
    code: 'ar-Grek', // as in a psalm from the 8th century
    name: 'ελγαραβηἱεὑ',
    english: 'Arabic (Greek letters)',
    font: { family: 'Psalm Greek', letter: 'ὑ' },
    numbersLike: 'ar-Grek-u-nu-latn',
    traits: ['small-tables'],
  },
  {
    code: 'ar-Nbat',
    name: '𐢁𐢑𐢗𐢛𐢃𐢍𐢞',
    english: 'Arabic (Nabataean)',
    font: { family: 'Nabataean', letter: '𐢁' },
    numbersLike: 'ar-Nbat-u-nu-latn',
  },
  {
    code: 'ar-Narb',
    name: '𐪑𐪁𐪒𐪇𐪈𐪚𐪉',
    english: 'Arabic (Safaitic)',
    font: { family: 'Safaitic', letter: '𐪁' },
    numbersLike: 'ar-Narb-u-nu-latn',
  },
  {
    code: 'ar-Sarb',
    name: '𐩱𐩡𐩲𐩧𐩨𐩺𐩩',
    english: 'Arabic (South Arabian)',
    font: { family: 'South Arabian', letter: '𐩱' },
    numbersLike: 'ar-Sarb-u-nu-latn',
  },
  { code: 'fa', name: 'فارسی', numbersLike: 'fa-u-nu-arabext' },
  {
    code: 'fa-Latn',
    name: 'Farsi',
    english: 'Persian (Latin letters)',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'fa',
    traits: ['small-tables', 'smaller-tables', 'smallest-tables', 'paired-modes-small'],
  },
  {
    code: 'fa-Mani', // poems of the 10th century from Turfan
    name: '𐫜𐫀𐫡𐫘𐫏',
    english: 'Persian (Manichaean script)',
    font: { family: 'Manichaean', letter: '𐫀', line: 1.7 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'fa',
    traits: ['small-tables', 'smaller-tables', 'smallest-tables', 'paired-modes-small', 'natural-spacing'],
  },
  {
    code: 'ckb', // Sorani, with a letter for every vowel
    name: 'کوردی',
    english: 'Kurdish (Sorani)',
    numbersLike: 'ar-EG-u-nu-arab', // ١٬٢٣٤٫٥
    pluralsLike: 'id', // one form: a noun after a number stays as it is
  },
  {
    code: 'bal',
    name: 'بلوچی',
    english: 'Balochi',
    numbersLike: 'en-GB-u-nu-latn', // 1,234.5
    pluralsLike: 'id', // one form: a noun after a number stays as it is
  },
  {
    code: 'bal-Latn',
    name: 'Balòci',
    english: 'Balochi (Latin letters)',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'id',
  },
  { code: 'ur', name: 'اردو' },
  { code: 'ur-Latn', name: 'Roman Urdu', english: 'Urdu (Latin letters)' },
  {
    code: 'ur-Deva', // poetry and novels printed in India
    name: 'उर्दू',
    english: 'Urdu (Devanagari)',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'ur',
    traits: ['natural-spacing'],
  },
  // Punjabi counts in lakhs, 12,34,567.8, in India; not every browser knows
  { code: 'pa', name: 'ਪੰਜਾਬੀ', numbersLike: 'en-IN-u-nu-latn', pluralsLike: 'hi', traits: ['natural-spacing'] },
  {
    code: 'pa-Arab',
    name: 'پنجابی',
    english: 'Punjabi (Shahmukhi)',
    numbersLike: 'en-GB-u-nu-latn', // 1,234,567.8 in Pakistan
    pluralsLike: 'hi',
  },
  {
    code: 'pa-Latn', // as people type it; no spelling is official
    name: 'Punjabi',
    english: 'Punjabi (Latin letters)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'hi',
  },
  {
    code: 'pa-Deva',
    name: 'पंजाबी',
    english: 'Punjabi (Devanagari)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'hi',
    traits: ['natural-spacing'],
  },
  {
    code: 'pa-Mahj', // the account books of merchants, until the 20th century
    name: '𑅨𑅛𑅪',
    short: 'MAH',
    english: 'Punjabi (Mahajani)',
    font: { family: 'Mahajani', letter: '𑅨', line: 1.7 },
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'hi',
    traits: ['natural-spacing'],
  },
  {
    code: 'zgh-Tfng',
    name: 'ⵜⴰⵎⴰⵣⵉⵖⵜ',
    english: 'Tamazight (Tifinagh)',
    font: { family: 'Noto Sans Tifinagh', letter: 'ⴰ' },
    numbersLike: 'fr', // 1 234,5
    pluralsLike: 'id', // one form: a number is joined to the noun by ⵏ
    traits: ['natural-spacing'],
  },
  {
    code: 'zgh-Latn',
    name: 'Tamaziɣt',
    english: 'Tamazight (Latin letters)',
    numbersLike: 'fr',
    pluralsLike: 'id',
  },
  {
    code: 'zgh-Arab',
    name: 'تامازيغت',
    english: 'Tamazight (Arabic letters)',
    numbersLike: 'fr',
    pluralsLike: 'id',
  },
  { code: 'ka', name: 'ქართული', numbersLike: 'pl', traits: ['divided-words', 'small-tables', ...PAIRED_MODES] }, // 85 821,5; Chrome does not know it
  {
    code: 'ka-Geok', // the books of the church
    name: 'Ⴕⴀⴐⴇⴓⴊⴈ',
    english: 'Georgian (church letters)',
    font: { family: 'Nuskhuri', letter: 'ⴀ', line: 1.7 },
    numbersLike: 'pl',
    pluralsLike: 'ka',
    traits: [...LONG_WORDS, ...PAIRED_MODES, 'small-menu-window'],
  },
  {
    code: 'bci',
    name: 'Wawle',
    english: 'Baoulé',
    numbersLike: 'fr',
    pluralsLike: 'id', // one form: a word after the noun shows the number
  },
  {
    code: 'bm-Nkoo', // the literary language of N'Ko, which Maninka, Bambara and Dyula readers share
    otherTags: ['nqo'],
    name: 'ߒߞߏ',
    short: 'NQO',
    english: 'N’Ko',
    font: { family: 'NKo', letter: 'ߞ', line: 1.9 },
    numbersLike: 'en-GB-u-nu-nkoo', // ߁,߂߃߄.߅
    pluralsLike: 'id', // one form: a noun after a number stays as it is
    traits: ['natural-spacing'],
  },
  {
    code: 'bm-Latn', // as schools and newspapers in Mali write it
    otherTags: ['bm'],
    name: 'Bamanankan',
    english: 'Bambara',
    numbersLike: 'en-GB', // 1,234.5
    pluralsLike: 'de',
    traits: ['small-tables', 'smaller-tables', 'paired-modes'],
  },
  { code: 'ha', name: 'Hausa', traits: [...LONG_WORDS, 'paired-modes'] },
  {
    code: 'ha-Arab',
    name: 'هَوْسَ',
    english: 'Hausa (Ajami)',
    font: { family: 'Sudanic', letter: 'ڠ', line: 2.1 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'ha',
    traits: ['natural-spacing'],
  },
  { code: 'sw', name: 'Kiswahili', traits: [...LONG_WORDS, 'paired-modes'] },
  {
    code: 'sw-Arab', // the spelling of Mombasa, with a sign for every vowel
    name: 'كِسْوَهِيلِ',
    english: 'Swahili (Ajami)',
    font: { family: 'Sudanic', letter: 'ڠ', line: 2.1 },
    numbersLike: 'sw-u-nu-latn',
    pluralsLike: 'sw',
    traits: ['small-tables', 'smaller-tables', 'smallest-tables', 'natural-spacing'],
  },
  {
    code: 'ss',
    name: 'siSwati',
    english: 'Swati',
    numbersLike: 'af', // 1 234,5
    traits: PAIRED_MODES,
  },
  {
    code: 'tum',
    name: 'Citumbuka',
    english: 'Tumbuka',
    letters: 'aŵ',
    numbersLike: 'en-GB',
    pluralsLike: 'sw',
    traits: ['small-tables', 'smaller-tables'],
  },
  {
    code: 'tum-x-old', // the spelling of newspapers and of the Wikipedia
    name: 'Chitumbuka',
    english: 'Tumbuka (older spelling)',
    numbersLike: 'en-GB',
    pluralsLike: 'sw',
    traits: ['small-tables', 'smaller-tables'],
  },
  {
    code: 'tum-Mwgo', // the code its proposal asks for
    name: '𖸂𖸡𖸓𖸣𖸥𖸁𖸣𖸊',
    short: 'TUM',
    english: 'Tumbuka (Mwangwego)',
    font: { family: 'Mwangwego', letter: '\u{16e00}' },
    numbersLike: 'en-GB',
    pluralsLike: 'sw',
    traits: ['small-tables', 'smaller-tables'],
  },
  {
    code: 'bem',
    name: 'Ichibemba',
    english: 'Bemba',
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun is in the plural before any number
    traits: [...LONG_WORDS, 'paired-modes'],
  },
  {
    code: 'ndc-ZW',
    otherTags: ['ndc'], // also of Mozambique, where the spelling differs a little
    name: 'ChiNdau',
    english: 'Ndau',
    numbersLike: 'en-GB', // 1,234.5
    pluralsLike: 'de', // one and more
    traits: [...LONG_WORDS, 'paired-modes'],
  },
  {
    code: 'tn',
    name: 'Setswana',
    english: 'Tswana',
    letters: 'aš',
    numbersLike: 'en-GB-u-nu-latn', // 1,234.5
  },
  { code: 'nus', name: 'Thok Nath', english: 'Nuer', numbersLike: 'en-GB', pluralsLike: 'id', traits: PAIRED_MODES }, // 1,234.5
  {
    code: 'nus-Arab', // schoolbooks of the Sudan in the 1950s
    name: 'ثٔك نَث',
    english: 'Nuer (Arabic letters)',
    font: { family: 'Sudanic', letter: 'ݧ', line: 2.1 },
    numbersLike: 'en-GB',
    pluralsLike: 'id',
    traits: [...PAIRED_MODES, 'natural-spacing'],
  },
  { code: 'ti', name: 'ትግርኛ', traits: [...PAIRED_MODES, 'natural-spacing'] },
  { code: 'hi', name: 'हिन्दी', traits: ['natural-spacing'] },
  {
    code: 'hi-Latn',
    name: 'Hindi',
    english: 'Hindi (Latin letters)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'hi',
    traits: ['small-tables', 'smaller-tables', 'smallest-tables', 'paired-modes'],
  },
  { code: 'mr', name: 'मराठी', numbersLike: 'mr-u-nu-deva', traits: ['natural-spacing'] },
  {
    code: 'mr-Modi', // the letters and accounts of Maharashtra until the 1950s
    name: '𑘦𑘨𑘰𑘙𑘲',
    english: 'Marathi (Modi script)',
    font: { family: 'Modi', letter: '𑘎', line: 1.95 },
    numbersLike: 'mr-u-nu-latn',
    pluralsLike: 'mr',
    traits: [...LONG_WORDS, 'natural-spacing'],
  },
  { code: 'bn', name: 'বাংলা', numbersLike: 'bn-u-nu-beng', traits: ['natural-spacing'] },
  {
    code: 'bn-Latn',
    name: 'Bangla',
    english: 'Bengali (Latin letters)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'bn',
    traits: ['small-tables', 'smaller-tables', 'smallest-tables'],
  },
  {
    code: 'bn-Sylo', // the puthis of Sylhet, until the 1970s
    name: 'ꠛꠣꠋꠟꠣ',
    english: 'Bengali (Sylheti Nagri)',
    font: { family: 'Sylheti Nagri', letter: 'ꠇ', line: 1.8 },
    numbersLike: 'bn-u-nu-beng',
    pluralsLike: 'bn',
    traits: ['natural-spacing'],
  },
  { code: 'gu', name: 'ગુજરાતી', traits: ['natural-spacing'] },
  {
    code: 'gu-Khoj', // the hymns of the Ismailis
    name: '𑈊𑈯𑈐𑈦𑈬𑈙𑈮',
    english: 'Gujarati (Khojki script)',
    font: { family: 'Khojki', letter: '𑈈', line: 2 },
    numbersLike: 'gu-u-nu-latn',
    pluralsLike: 'gu',
    traits: ['natural-spacing'],
  },
  { code: 'ne', name: 'नेपाली', numbersLike: 'hi-u-nu-deva', traits: ['smaller-tables', 'natural-spacing'] },
  {
    code: 'bho',
    name: 'भोजपुरी',
    english: 'Bhojpuri',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'id',
    traits: ['divided-words', 'natural-spacing'],
  }, // one form: a noun after a number stays as it is
  {
    code: 'bho-Kthi', // the hand of the scribes of Bihar, until the 20th century
    name: '𑂦𑂷𑂔𑂣𑂳𑂩𑂲',
    short: 'KAI',
    english: 'Bhojpuri (Kaithi)',
    font: { family: 'Kaithi', letter: '𑂦', line: 1.9 },
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'id',
    traits: ['divided-words', 'natural-spacing'],
  },
  {
    code: 'bho-Latn',
    name: 'Bhojpuri',
    english: 'Bhojpuri (Latin letters)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'id',
    traits: ['divided-words', 'small-tables'],
  },
  {
    code: 'mai',
    name: 'मैथिली',
    english: 'Maithili',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'id', // one form: a noun after a number stays as it is
    traits: ['natural-spacing'],
  },
  {
    code: 'mai-Tirh',
    name: '𑒧𑒻𑒟𑒱𑒪𑒲',
    english: 'Maithili (Tirhuta)',
    font: { family: 'Tirhuta', letter: '𑒏', line: 1.9 },
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'id',
    traits: ['natural-spacing'],
  },
  {
    code: 'mai-Newa', // songs and plays at the courts of Nepal
    name: '𑐩𑐿𑐠𑐶𑐮𑐷',
    english: 'Maithili (Newar script)',
    font: { family: 'Newa', letter: '𑐎', line: 1.9 },
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'id',
    traits: ['natural-spacing'],
  },
  // Konkani counts in lakhs, 12,34,567.8; not every browser knows
  {
    code: 'sa',
    name: 'संस्कृतम्',
    english: 'Sanskrit',
    numbersLike: 'mr-u-nu-deva', // १,२३४.५
    pluralsLike: 'iu', // one, two and more, as its nouns have it
    traits: [...LONG_WORDS, 'natural-spacing'],
  },
  {
    code: 'sa-Latn', // the marks of scholars and of yoga books
    name: 'saṃskṛtam',
    english: 'Sanskrit (Latin letters)',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'iu',
    traits: [...LONG_WORDS, 'paired-modes', 'small-menu-window'],
  },
  {
    code: 'sa-Sinh', // the books of Sri Lanka
    name: 'සංස්කෘතම්',
    english: 'Sanskrit (Sinhala script)',
    font: { family: 'Sinhala', letter: 'ක', line: 1.9 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'iu',
    traits: [
      ...LONG_WORDS,
      'smallest-tables',
      'paired-modes',
      'small-menu',
      'small-menu-window',
      'long-name',
      'natural-spacing',
    ],
  },
  {
    code: 'sa-Gran', // the temples and palm leaves of the Tamil country
    name: '𑌸𑌂𑌸𑍍𑌕𑍃𑌤𑌮𑍍',
    english: 'Sanskrit (Grantha script)',
    font: { family: 'Grantha', letter: '𑌕', line: 2 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'iu',
    traits: [...LONG_WORDS, 'paired-modes', 'small-menu', 'natural-spacing'],
  },
  {
    code: 'sa-Nand', // the stones and plates of Vijayanagara
    name: '𑧍𑧞𑧍𑧠𑦮𑧖𑦽𑧆𑧠',
    english: 'Sanskrit (Nandinagari)',
    font: { family: 'Nandinagari', letter: '𑦮', line: 1.9 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'iu',
    traits: [...LONG_WORDS, 'paired-modes', 'natural-spacing'],
  },
  {
    code: 'sa-Shrd', // Kashmir
    name: '𑆱𑆁𑆱𑇀𑆑𑆸𑆠𑆩𑇀',
    english: 'Sanskrit (Sharada script)',
    font: { family: 'Sharada', letter: '𑆑', line: 1.9 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'iu',
    traits: [...LONG_WORDS, 'paired-modes', 'natural-spacing'],
  },
  {
    code: 'sa-Sidd', // the mantras of temples in China and Japan
    name: '𑖭𑖽𑖭𑖿𑖎𑖴𑖝𑖦𑖿',
    english: 'Sanskrit (Siddham script)',
    font: { family: 'Siddham', letter: '𑖎', line: 2 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'iu',
    traits: [...LONG_WORDS, 'paired-modes', 'natural-spacing'],
  },
  {
    code: 'sa-Brah', // the first stones with Sanskrit, 1st century BC
    name: '𑀲𑀁𑀲𑁆𑀓𑀾𑀢𑀫𑁆',
    english: 'Sanskrit (Brahmi script)',
    font: { family: 'Brahmi', letter: '𑀓', line: 1.9 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'iu',
    traits: [...LONG_WORDS, 'paired-modes', 'natural-spacing'],
  },
  {
    code: 'kok',
    name: 'कोंकणी',
    english: 'Konkani',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'mr',
    traits: [...LONG_WORDS, 'natural-spacing'],
  }, // browsers take "gom", Goan Konkani, for this
  {
    code: 'kok-Latn',
    name: 'Konknni',
    english: 'Konkani (Roman letters)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'mr',
    traits: LONG_WORDS,
  }, // Romi, printed in Goa since 1622
  {
    code: 'kok-Knda',
    name: 'ಕೊಂಕಣಿ',
    english: 'Konkani (Kannada script)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'mr',
    traits: [...LONG_WORDS, 'natural-spacing'],
  }, // in Karnataka
  {
    code: 'kok-Mlym', // in Kerala
    name: 'കൊങ്കണി',
    english: 'Konkani (Malayalam script)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'mr',
    traits: [...LONG_WORDS, 'paired-modes', 'small-tabs', 'natural-spacing'],
  },
  {
    code: 'kok-Arab',
    name: 'کونکنی',
    english: 'Konkani (Nawayathi, Arabic letters)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'mr',
    traits: LONG_WORDS,
  }, // around Bhatkal
  {
    code: 'kok-Modi', // the running hand of the old offices
    name: '𑘎𑘻𑘽𑘎𑘜𑘲',
    english: 'Konkani (Modi script)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'mr',
    font: { family: 'Modi', letter: '𑘎' },
    traits: [...LONG_WORDS, 'natural-spacing'],
  },
  {
    code: 'kok-x-kandevi', // the village books of Goa until the 18th century: the same texts in another font
    name: 'कोंकणी',
    short: 'KAN',
    english: 'Konkani (Kandevi script)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'mr',
    font: { family: 'Kandevi', letter: 'क' },
    texts: 'kok',
    traits: [...LONG_WORDS, 'natural-spacing'],
  },
  { code: 'te', name: 'తెలుగు', traits: ['natural-spacing'] },
  // its own letters, Tigalari, are used no more: people write Tulu with those of Kannada
  {
    code: 'tcy',
    name: 'ತುಳು',
    english: 'Tulu',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'kn',
    traits: ['natural-spacing'],
  },
  {
    code: 'tcy-Tutg',
    name: '𑎡𑎻𑎳𑎻',
    english: 'Tulu (Tigalari)',
    font: { family: 'Tigalari', letter: '𑎒', line: 2.2 },
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'kn',
    traits: ['small-tables', 'smaller-tables', 'smallest-tables', 'natural-spacing'],
  },
  {
    code: 'sat',
    name: 'ᱥᱟᱱᱛᱟᱲᱤ',
    english: 'Santali',
    font: { family: 'Noto Sans Ol Chiki', letter: 'ᱚ' },
    numbersLike: 'en-u-nu-olck', // ᱑,᱒᱓᱔.᱕
    pluralsLike: 'he', // one, two and more
    traits: ['natural-spacing'],
  },
  {
    code: 'sat-Latn',
    name: 'Santaṛi',
    english: 'Santali (Latin letters)',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'he',
  },
  {
    code: 'sat-Beng',
    name: 'সান্তাড়ি',
    english: 'Santali (Bengali letters)',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'he',
    traits: ['natural-spacing'],
  },
  {
    code: 'sat-Deva',
    name: 'सान्ताड़ि',
    english: 'Santali (Devanagari)',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'he',
    traits: ['natural-spacing'],
  },
  {
    code: 'sat-Orya',
    name: 'ସାନ୍ତାଡ଼ି',
    english: 'Santali (Odia letters)',
    numbersLike: 'en-GB-u-nu-latn',
    pluralsLike: 'he',
    traits: ['natural-spacing'],
  },
  {
    code: 'dv',
    name: 'ދިވެހި',
    english: 'Dhivehi',
    font: { family: 'Noto Sans Thaana', letter: 'ދ' },
    numbersLike: 'en-GB', // 1,234.5
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'dv-Latn',
    name: 'Dhivehi',
    english: 'Dhivehi (Latin letters)',
    numbersLike: 'en-GB',
    pluralsLike: 'id',
  },
  { code: 'vi', name: 'Tiếng Việt', letters: 'aữ' },
  {
    code: 'bo',
    name: 'བོད་ཡིག',
    english: 'Tibetan',
    font: { family: 'Tibetan', letter: 'ཀ' },
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'bo-x-ume', // the hand Tibetans write in
    name: 'བོད་ཡིག',
    english: 'Tibetan (Umê)',
    texts: 'bo',
    font: { family: 'Ume', letter: 'ཀ' },
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'bo-Latn', // letter for letter, after Wylie
    name: 'bod yig',
    english: 'Tibetan (Wylie)',
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'bo-Phag', // the script of the Mongol empire, still on seals
    name: 'ꡎꡡꡊ ꡗꡞꡂ',
    short: 'BO',
    english: 'Tibetan (ʼPhags-pa)',
    font: { family: 'Phags-pa', letter: 'ꡀ' },
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'bo-Soyo',
    name: '𑩲𑩕𑩭𑪚𑩻𑩑𑩞',
    short: 'BO',
    english: 'Tibetan (Soyombo)',
    font: { family: 'Soyombo', letter: '𑩜' },
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'bo-Zanb',
    name: '𑨠𑨆𑨛𑩁𑨪𑨁𑨍',
    short: 'BO',
    english: 'Tibetan (Zanabazar)',
    font: { family: 'Zanabazar', letter: '𑨋' },
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'dz',
    name: 'རྫོང་ཁ',
    english: 'Dzongkha',
    font: { family: 'Bhutanese', letter: 'ཀ' },
    numbersLike: 'hi-u-nu-tibt', // ༡༢,༣༤,༥༦༧.༨༩
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'dz-x-joyig', // the quick hand of Bhutan, still on signs and invitations
    name: 'རྫོང་ཁ',
    english: 'Dzongkha (Joyig)',
    texts: 'dz',
    font: { family: 'Joyig', letter: 'ཀ' },
    numbersLike: 'hi-u-nu-tibt',
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  {
    code: 'dz-Latn', // as it is spoken, after the official romanization of 1991
    name: 'Dzongkha',
    english: 'Dzongkha (Latin)',
    numbersLike: 'en-IN-u-nu-latn',
    pluralsLike: 'id', // one form: a noun after a number does not change
    traits: ['small-tables'],
  },
  {
    code: 'cnh',
    name: 'Laiholh',
    english: 'Hakha Chin',
    letters: 'aṭ',
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number does not change
  },
  { code: 'id', name: 'Bahasa Indonesia', traits: [...LONG_WORDS, 'long-name'] },
  {
    code: 'id-Arab', // the letters of the Malay world until the 20th century
    name: 'بهاس ايندونيسيا',
    english: 'Indonesian (Jawi)',
    font: { family: 'Sudanic', letter: 'ڠ', line: 1.8 },
    numbersLike: 'id',
    pluralsLike: 'id',
    traits: ['small-tables', 'smaller-tables', 'smallest-tables', 'natural-spacing'],
  },
  {
    code: 'ace',
    name: 'Bahsa Acèh',
    english: 'Acehnese',
    numbersLike: 'id', // 10.000 and 0,45
    pluralsLike: 'id', // one form
  },
  {
    code: 'ban',
    name: 'Basa Bali',
    english: 'Balinese',
    numbersLike: 'id',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'paired-modes-small', 'paired-modes-beside'],
  },
  {
    code: 'ban-Bali',
    name: 'ᬩᬲᬩᬮᬶ',
    english: 'Balinese (Balinese script)',
    font: { family: 'Balinese', letter: 'ᬩ', line: 2.3 },
    numbersLike: 'id',
    pluralsLike: 'id',
    traits: [
      ...LONG_WORDS,
      'paired-modes',
      'paired-modes-beside',
      'small-menu',
      'small-menu-window',
      'natural-spacing',
    ],
  },
  {
    code: 'su',
    name: 'Basa Sunda',
    numbersLike: 'id', // 10.000 and 0,45
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'paired-modes-small'],
  },
  {
    code: 'su-Sund',
    name: 'ᮘᮞ ᮞᮥᮔ᮪ᮓ',
    english: 'Sundanese (Sundanese script)',
    font: { family: 'Sundanese', letter: 'ᮊ', line: 1.9 },
    numbersLike: 'id',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'natural-spacing'],
  },
  {
    code: 'su-Java', // Cacarakan, until the early 20th century
    name: 'ꦧꦱ ꦱꦸꦤ꧀ꦝ',
    english: 'Sundanese (Javanese letters)',
    font: { family: 'Javanese', letter: 'ꦏ', line: 2.2 },
    numbersLike: 'id',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, 'paired-modes', 'natural-spacing'],
  },
  {
    code: 'iba',
    name: 'Jaku Iban',
    english: 'Iban',
    numbersLike: 'en-GB', // 1,234.5
    pluralsLike: 'id', // one form: a noun after a number does not change
    traits: ['small-tables', 'smaller-tables', 'paired-modes'],
  },
  {
    code: 'tet',
    name: 'Tetun',
    english: 'Tetum',
    numbersLike: 'pt', // 1.234,5
    pluralsLike: 'id', // one form: a noun after a number does not change
    traits: LONG_WORDS,
  },
  {
    code: 'bik',
    name: 'Bikol',
    english: 'Bikol',
    numbersLike: 'en-GB',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, ...PAIRED_MODES],
  }, // 1,234.5
  {
    code: 'bik-Tglg', // Basahan, before the Latin letters and beside them until the 19th century
    name: 'ᜊᜒᜃᜓᜎ᜔',
    english: 'Bikol (Basahan)',
    font: { family: 'Basahan', letter: 'ᜊ', line: 1.9 },
    numbersLike: 'en-GB',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, ...PAIRED_MODES, 'small-menu', 'natural-spacing'],
  },
  {
    code: 'pam',
    name: 'Kapampangan',
    english: 'Kapampangan',
    numbersLike: 'en-GB', // 1,234.5
    pluralsLike: 'de', // one and more
    traits: [...LONG_WORDS, ...PAIRED_MODES, 'small-menu-window'],
  },
  {
    code: 'pam-x-kulitan',
    name: 'ᜃᜉᜋ᜔ᜉᜅᜈ᜔',
    short: 'KUL',
    english: 'Kapampangan (Kulitan)',
    font: { family: 'Kulitan', letter: 'ᜃ', line: 2.1 },
    numbersLike: 'en-GB',
    pluralsLike: 'de',
    traits: [...LONG_WORDS, 'paired-modes', 'natural-spacing'],
  },
  {
    code: 'bua',
    name: 'Буряад',
    english: 'Buryat',
    letters: 'aиү',
    numbersLike: 'ru', // 10 000 and 0,45
    pluralsLike: 'id', // one form: a noun after a number stays as it is
    traits: [...LONG_WORDS, 'paired-modes'],
  },
  {
    code: 'zh-CN',
    otherTags: ['zh-Hans'], // also in Singapore; not for the traditional characters of Taiwan and Hong Kong
    name: '简体中文',
    english: 'Chinese (Simplified)',
    traits: ['natural-spacing'],
  },
  {
    code: 'zh-TW',
    otherTags: ['zh-Hant'], // also in Hong Kong and Macau
    name: '繁體中文',
    english: 'Chinese (Traditional)',
    traits: ['natural-spacing'],
  },
  {
    code: 'zh-Bopo', // how children in Taiwan learn to read
    name: 'ㄓㄨㄥ ㄨㄣˊ',
    english: 'Chinese (Zhuyin)',
    numbersLike: 'zh-TW',
    pluralsLike: 'zh',
    traits: [
      ...LONG_WORDS,
      'smallest-tables',
      'wrapped-modes',
      'small-menu',
      'small-menu-window',
      'long-name',
      'code-for-name',
      'small-replay',
      'natural-spacing',
    ],
  },
  { code: 'yue', name: '廣東話', traits: ['natural-spacing'] },
  { code: 'ja', name: '日本語', traits: ['natural-spacing'] },
  { code: 'ko', name: '한국어', traits: ['natural-spacing'] },
  {
    code: 'sm',
    name: 'Gagana Sāmoa',
    letters: 'aā',
    font: { family: 'Samoan Glottal Stop', letter: 'ʻ' },
    numbersLike: 'en-GB', // 1,234.5
    pluralsLike: 'id', // one form: a word before the noun shows the number
  },
  {
    code: 'sm-x-nomarks',
    name: 'Gagana Samoa',
    english: 'Samoan, without marks',
    numbersLike: 'en-GB',
    pluralsLike: 'id',
  },
  {
    code: 'ty',
    name: 'Reo Tahiti',
    english: 'Tahitian',
    numbersLike: 'fr',
    pluralsLike: 'id', // one form: a word before the noun shows the number
  },
  {
    code: 'mi',
    name: 'Te Reo Māori',
    letters: 'aā',
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a word before the noun shows the number
    traits: ['small-tables'],
  },
  {
    code: 'mh',
    name: 'Kajin M̧ajeļ',
    english: 'Marshallese',
    letters: 'aļ',
    font: { family: 'Marked Letters', letter: 'm' },
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a word before the noun shows the number
    traits: ['paired-modes'],
  },
  {
    code: 'chk',
    name: 'Fóósun Chuuk',
    english: 'Chuukese',
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number stays as it is
    traits: ['small-tables', 'smaller-tables', 'paired-modes'],
  },
  {
    code: 'iu-Latn', // the Latin letters of Nunavut, without marks
    name: 'Inuktut',
    english: 'Inuktitut (Latin letters)',
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: the texts name what is counted first, as a label
    traits: [...LONG_WORDS, ...PAIRED_MODES, 'small-menu', 'small-tabs'],
  },
  {
    code: 'iu-Cans',
    name: 'ᐃᓄᒃᑎᑐᑦ',
    english: 'Inuktitut (syllabics)',
    font: { family: 'Syllabics', letter: 'ᐃ', line: 1.75 },
    numbersLike: 'en-GB',
    pluralsLike: 'id',
    traits: [...LONG_WORDS, ...PAIRED_MODES, 'small-menu', 'small-tabs', 'natural-spacing'],
  },
  {
    code: 'jam', // the spelling of Cassidy and the Jamaican Language Unit
    name: 'Patwa',
    english: 'Jamaican Patois',
    numbersLike: 'en-GB',
    pluralsLike: 'id', // one form: a noun after a number stays as it is
  },
  {
    code: 'pap', // the spelling of Curaçao and Bonaire
    name: 'Papiamentu',
    english: 'Papiamento',
    numbersLike: 'nl', // 1.234,5
    traits: ['small-tables', 'paired-modes-small'],
  },
  {
    code: 'nhe',
    name: 'Nahuatl',
    english: 'Nahuatl (Eastern Huasteca)',
    numbersLike: 'es-MX', // 1,234.5
    pluralsLike: 'id', // one form in the texts: a word for things is the same after any number
    traits: [...LONG_WORDS, ...PAIRED_MODES, 'small-menu', 'small-tabs'],
  },
  {
    code: 'yua',
    name: 'Maayat’aan',
    english: 'Yucatec Maya',
    numbersLike: 'es-MX', // 1,234.5
    pluralsLike: 'id', // one form: a word after the number shows what is counted
    traits: ['small-tables'],
  },
  {
    code: 'kek',
    name: 'Q’eqchi’',
    english: 'Qʼeqchiʼ',
    numbersLike: 'es-MX', // 1,234.5
    pluralsLike: 'id', // one form: a noun after a number stays as it is
    traits: ['small-tables', ...PAIRED_MODES],
  },
  {
    code: 'mam',
    name: 'Qyol Mam',
    english: 'Mam',
    letters: 'aẍ',
    numbersLike: 'es-MX', // 1,234.5
    pluralsLike: 'de', // one and more
    traits: ['small-tables', ...PAIRED_MODES],
  },
  {
    code: 'qu', // of Ayacucho, whose spelling has no marks for the sounds that only Cuzco and Bolivia have
    otherTags: ['quy', 'quz'],
    name: 'Runasimi',
    english: 'Quechua',
    numbersLike: 'es-MX', // 1,234.5
    pluralsLike: 'de', // one and more; Safari knows a single form
    traits: [...LONG_WORDS, ...PAIRED_MODES],
  },
  {
    code: 'egy-Egyp',
    name: '𓂋𓏤𓈖𓆎𓅓𓏏𓊖',
    english: 'Ancient Egyptian',
    font: { family: 'Noto Sans Egyptian Hieroglyphs', letter: '𓂋' },
    traits: ['signs', 'natural-spacing'],
  },
  {
    code: 'sux-Xsux',
    name: '𒅴𒂠', // "tongue of the land"
    english: 'Sumerian',
    font: { family: 'Noto Sans Cuneiform', letter: '𒅴' },
    traits: ['signs', 'wrapped-tables', 'code-for-name', 'small-replay', 'natural-spacing'],
  },
  {
    code: 'akk-Xsux',
    name: '𒀝𒅗𒁺𒌑',
    english: 'Akkadian',
    font: { family: 'Noto Sans Cuneiform', letter: '𒀝' },
    traits: ['signs', 'wrapped-tables', 'code-for-name', 'small-replay', 'natural-spacing'],
  },
  {
    code: 'got-Runr', // the eldest row, as on the ring of Pietroassa
    name: 'ᚷᚢᛏᛁᛊᚲᚨ ᚱᚨᛉᛞᚨ',
    short: 'Goth',
    english: 'Gothic (Elder Futhark)',
    font: { family: 'Runes', letter: 'ᚱ' },
    traits: ['signs', 'wrapped-tables', 'wrapped-modes'],
  },
  {
    code: 'got-Goth', // the alphabet of Wulfila's Bible
    name: '𐌲𐌿𐍄𐌹𐍃𐌺𐌰 𐍂𐌰𐌶𐌳𐌰',
    english: 'Gothic (Gothic alphabet)',
    font: { family: 'Gothic', letter: '𐌰', line: 1.7 },
    numbersLike: 'en-GB',
    pluralsLike: 'de',
    traits: ['divided-words', 'small-tables', 'wrapped-tables', 'wrapped-modes', 'small-menu-window', 'long-name'],
  },
  {
    code: 'ang-Runr', // the English row
    name: 'ᛖᛝᛚᛁᛊᚳ',
    short: 'Engl',
    english: 'Old English (Futhorc)',
    font: { family: 'Runes', letter: 'ᚱ' },
    traits: ['signs', 'wrapped-tables', 'wrapped-modes'],
  },
  {
    code: 'non-Runr-x-long', // the younger row, on most rune stones
    name: 'ᚾᚢᚱᚢᚾᛅ',
    short: 'Long',
    english: 'Old Norse (long-branch runes)',
    font: { family: 'Runes', letter: 'ᚱ' },
    traits: ['signs', 'wrapped-tables'],
  },
  {
    code: 'non-Runr-x-short', // the younger row, quicker to carve, as on the Rök stone
    name: 'ᚿᚢᚱᚢᚿᛆ',
    short: 'Twig',
    english: 'Old Norse (short-twig runes)',
    font: { family: 'Runes', letter: 'ᚱ' },
    traits: ['signs', 'wrapped-tables'],
  },
  {
    code: 'non-Runr-x-stavelos', // Hälsingland: the short twigs without their staves
    name: 'ᚿᚢᚱᚢᚿᛆ',
    short: 'Häls',
    english: 'Old Norse (staveless runes)',
    font: { family: 'Runes Staveless', letter: 'ᚱ' },
    traits: ['signs', 'wrapped-tables'],
  },
  {
    code: 'non-Runr-x-medieval', // a rune for every letter
    name: 'ᚿᚮᚱᚯᚿᛆ',
    short: 'Med',
    english: 'Old Norse (medieval runes)',
    font: { family: 'Runes', letter: 'ᚱ' },
    traits: ['signs', 'wrapped-tables'],
  },
  {
    code: 'sv-Runr-x-dalrunor', // Dalarna, until the 20th century
    name: 'ᛌᚢᛂᚿᛌᚴᛆ',
    short: 'Dal',
    english: 'Swedish (Dalecarlian runes)',
    font: { family: 'Runes Dalarna', letter: 'ᚱ' },
    numbersLike: 'sv',
    pluralsLike: 'sv',
    traits: ['signs', 'wrapped-tables'],
  },
  {
    code: 'och-x-early', // the scribes of King Wu Ding, about 1200 BC; the script has no code of its own
    name: '武丁言',
    short: 'Wu',
    english: 'Old Chinese (oracle bones, early)',
    font: { family: 'Oracle Bone Early', letter: '貞' },
    pluralsLike: 'id', // one form
    traits: ['signs', 'natural-spacing'],
  },
  {
    code: 'och-x-late', // those of the last Shang kings, about 1050 BC: the same texts, some signs in other shapes
    name: '帝辛言',
    short: 'Xin',
    english: 'Old Chinese (oracle bones, late)',
    font: { family: 'Oracle Bone Late', letter: '貞' },
    texts: 'och-x-early',
    pluralsLike: 'id', // one form
    traits: ['signs', 'natural-spacing'],
  },
  {
    code: 'yua-Maya', // the same language in the signs of the ancient cities
    name: 'ｍａｙａｔʼａｎａ', // ma-ya-t’a-na
    short: 'MAYA',
    english: 'Maya glyphs',
    font: { family: 'Maya Blocks', letter: 'ａ' },
    pluralsLike: 'id',
    traits: ['small-tables', 'signs', 'natural-spacing'],
  },
] as const satisfies readonly Language[];

/** The folder in locales/ that has the texts of a language. */
export const folderOf = ({ code, texts }: Language): string => texts ?? code;

/** The code of a language on this site. */
export type Lang = (typeof allLanguages)[number]['code'];

/** An entry of the catalog, by its known code. */
export type SiteLanguage = Language & { code: Lang };

/** Those of these languages that a build of the site offers: drafts are only on the sites of the people who make it. */
export const offered = <T extends Language>(all: readonly T[], showDrafts: boolean): readonly T[] =>
  all.filter(({ draft }) => showDrafts || !draft);

/** The build and the picker must agree on which languages a visitor may load. */
export const availableLanguages = (showDrafts: boolean) => offered<SiteLanguage>(allLanguages, showDrafts);
