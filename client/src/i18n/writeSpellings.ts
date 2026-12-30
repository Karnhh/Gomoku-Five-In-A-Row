// Writes the folders of the languages that are written in a second way: the same sentences, spelled by rules.
// Run it after changing a source: node --experimental-strip-types client/src/i18n/writeSpellings.ts
import { inNabataean, inSafaitic, inSouthArabian } from './arabic/consonants.ts';
import { inGreek } from './arabic/greek.ts';
import { inLatin } from './arabic/latin.ts';
import { inHebrew, inKufic, inSamaritan, inSyriac } from './arabic/sisters.ts';
import { inArabic as azerbaijaniInArabic } from './azerbaijani/arabic.ts';
import { inArmenian } from './azerbaijani/armenian.ts';
import { inCyrillic } from './azerbaijani/cyrillic.ts';
import { inGeorgian } from './azerbaijani/georgian.ts';
import { inBalineseScript } from './balinese/script.ts';
import { inLatin as balochiInLatin } from './balochi/latin.ts';
import { inIrulegi } from './basque/irulegi.ts';
import { inLatin as bengaliInLatin } from './bengali/latin.ts';
import { inNagri } from './bengali/nagri.ts';
import { inKaithi } from './bhojpuri/kaithi.ts';
import { inLatin as bhojpuriInLatin } from './bhojpuri/latin.ts';
import { inBasahan } from './bikol/basahan.ts';
import { inEnglishBraille } from './braille/english.ts';
import { inThaiBraille } from './braille/thai.ts';
import { allLanguages } from './catalog.ts';
import { inZhuyin } from './chinese/zhuyin.ts';
import { inModi } from './devanagari/modi.ts';
import { withLongS } from './dutch/blackletter.ts';
import { inRoman } from './dzongkha/roman.ts';
import { inDeseret } from './english/deseret.ts';
import { inShavian } from './esperanto/shavian.ts';
import { inShorthand } from './french/shorthand.ts';
import { inChurchLetters } from './georgian/church.ts';
import { inGothicLetters } from './gothic/letters.ts';
import { inCypriot } from './greek/cypriot.ts';
import { inLatin as greekInLatin } from './greek/latin.ts';
import { inKhojki } from './gujarati/khojki.ts';
import { inAjami } from './hausa/ajami.ts';
import { inLatin as hindiInLatin } from './hindi/latin.ts';
import { inJawi } from './indonesian/jawi.ts';
import { inSyllabics } from './inuktitut/syllabics.ts';
import { inKulitan } from './kapampangan/kulitan.ts';
import { inKannada, inMalayalam } from './konkani/brahmic.ts';
import { inNawayathi } from './konkani/nawayathi.ts';
import { inRomi } from './konkani/romi.ts';
import { inArabic as kyrgyzInArabic } from './kyrgyz/arabic.ts';
import { inOldTurkic } from './kyrgyz/orkhon.ts';
import { inGlagolitic } from './macedonian/glagolitic.ts';
import { inNewa } from './maithili/newa.ts';
import { inTirhuta } from './maithili/tirhuta.ts';
import { inModi as marathiInModi } from './marathi/modi.ts';
import { inArabic as nuerInArabic } from './nuer/arabic.ts';
import { inManichaean } from './persian/manichaean.ts';
import { inDevanagari } from './punjabi/devanagari.ts';
import { inLatin as punjabiInLatin } from './punjabi/latin.ts';
import { inMahajani } from './punjabi/mahajani.ts';
import { inShahmukhi } from './punjabi/shahmukhi.ts';
import { withoutMarks } from './samoan/marks.ts';
import { inLatin as sanskritInLatin } from './sanskrit/latin.ts';
import * as sanskrit from './sanskrit/scripts.ts';
import * as santali from './santali/scripts.ts';
import { toLatin as serbianInLatin } from './serbian/latin.ts';
import { inCacarakan } from './sundanese/cacarakan.ts';
import { inSundaneseScript } from './sundanese/script.ts';
import { inAjami as swahiliInAjami } from './swahili/ajami.ts';
import { toArabic, toLatin } from './tamazight/spelling.ts';
import { languageNamesFor } from './testTexts.ts';
import { mapTexts, NAMES_FILE, readTexts, textFiles, writeLanguage, type Texts } from './textFiles.ts';
import { toLatin as dhivehiInLatin } from './thaana/spelling.ts';
import { inPhagsPa, inSoyombo, inZanabazar } from './tibetan/mongol.ts';
import { inWylie } from './tibetan/wylie.ts';
import { inTigalari } from './tulu/tigalari.ts';
import { inMwangwego } from './tumbuka/mwangwego.ts';
import { inOldSpelling } from './tumbuka/oldSpelling.ts';
import { inDevanagari as urduInDevanagari } from './urdu/devanagari.ts';

/**
 * The language that has the texts, and what spells each of them. The same text in another folder tells a speller what
 * the text alone does not: the English one where a sentence starts, the Roman Urdu one which of two words it has.
 */
type Spelling = readonly [source: string, spell: (text: string, same?: string) => string, beside?: string];

/** Every language that is spelled from another, by its code. */
export const SPELLED: Record<string, Spelling> = {
  'ar-Latn': ['ar', inLatin],
  'ar-x-kufic': ['ar', inKufic],
  'ar-Hebr': ['ar', inHebrew],
  'ar-Syrc': ['ar', inSyriac],
  'ar-Samr': ['ar', inSamaritan],
  'ar-Grek': ['ar', inGreek],
  'ar-Nbat': ['ar', inNabataean],
  'ar-Narb': ['ar', inSafaitic],
  'ar-Sarb': ['ar', inSouthArabian],
  'az-Arab': ['az', azerbaijaniInArabic],
  'az-Armn': ['az', inArmenian],
  'az-Cyrl': ['az', inCyrillic],
  'az-Geor': ['az', inGeorgian],
  'ban-Bali': ['ban', inBalineseScript],
  'bho-Kthi': ['bho', inKaithi],
  'bho-Latn': ['bho', bhojpuriInLatin],
  'bik-Tglg': ['bik', inBasahan],
  'bo-Latn': ['bo', inWylie],
  'bo-Phag': ['bo', inPhagsPa],
  'bo-Soyo': ['bo', inSoyombo],
  'bo-Zanb': ['bo', inZanabazar],
  'dv-Latn': ['dv', dhivehiInLatin],
  'dz-Latn': ['dz', inRoman],
  'eo-Shaw': ['eo', inShavian],
  'eu-x-irulegi': ['eu', inIrulegi],
  'fr-Dupl': ['fr', inShorthand],
  'kok-Arab': ['kok', inNawayathi],
  'kok-Knda': ['kok', inKannada],
  'kok-Latn': ['kok', inRomi],
  'kok-Mlym': ['kok', inMalayalam],
  'kok-Modi': ['kok', inModi],
  'nl-Latf': ['nl', withLongS],
  'nus-Arab': ['nus', nuerInArabic],
  'pa-Arab': ['pa', inShahmukhi],
  'pa-Deva': ['pa', inDevanagari],
  'pa-Latn': ['pa', punjabiInLatin],
  'pa-Mahj': ['pa', inMahajani],
  'sm-x-nomarks': ['sm', withoutMarks],
  'sr-Latn': ['sr', serbianInLatin],
  'tum-x-old': ['tum', inOldSpelling],
  'tum-Mwgo': ['tum', inMwangwego],
  'bal-Latn': ['bal', balochiInLatin],
  'bn-Latn': ['bn', bengaliInLatin],
  'el-Latn': ['el', greekInLatin],
  'en-Brai': ['en-US', inEnglishBraille],
  'ha-Arab': ['ha', inAjami],
  'hi-Latn': ['hi', hindiInLatin],
  'iu-Cans': ['iu-Latn', inSyllabics],
  'ka-Geok': ['ka', inChurchLetters],
  'ky-Arab': ['ky', kyrgyzInArabic],
  'mai-Tirh': ['mai', inTirhuta],
  'pam-x-kulitan': ['pam', inKulitan],
  'sa-Latn': ['sa', sanskritInLatin],
  'sat-Beng': ['sat', santali.inBengali],
  'sat-Deva': ['sat', santali.inDevanagari],
  'sat-Latn': ['sat', santali.inLatin],
  'sat-Orya': ['sat', santali.inOdia],
  'su-Sund': ['su', inSundaneseScript],
  'tcy-Tutg': ['tcy', inTigalari],
  'th-Brai': ['th', inThaiBraille],
  'ur-Deva': ['ur', urduInDevanagari, 'ur-Latn'],
  'bn-Sylo': ['bn', inNagri],
  'el-Cprt': ['el', inCypriot],
  'en-Dsrt': ['en-US', inDeseret],
  'fa-Mani': ['fa', inManichaean],
  'got-Goth': ['../i18n/runes/texts/got', inGothicLetters],
  'gu-Khoj': ['gu', inKhojki],
  'id-Arab': ['id', inJawi],
  'ky-Orkh': ['ky', inOldTurkic],
  'mai-Newa': ['mai', inNewa],
  'mk-Glag': ['mk', inGlagolitic],
  'mr-Modi': ['mr', marathiInModi],
  'sa-Brah': ['sa', sanskrit.inBrahmi],
  'sa-Gran': ['sa', sanskrit.inGrantha],
  'sa-Nand': ['sa', sanskrit.inNandinagari],
  'sa-Shrd': ['sa', sanskrit.inSharada],
  'sa-Sidd': ['sa', sanskrit.inSiddham],
  'sa-Sinh': ['sa', sanskrit.inSinhala],
  'su-Java': ['su', inCacarakan],
  'sw-Arab': ['sw', swahiliInAjami],
  'zh-Bopo': ['zh-TW', inZhuyin],
  'zgh-Latn': ['zgh-Tfng', toLatin],
  'zgh-Arab': ['zgh-Tfng', toArabic],
};

/** Looked for in the names a device gives its cameras, which are in the usual script. */
const DEVICE_WORDS = 'cameraSideWords';
/** Seven of these stand in a row. Where letters need more room than in the source, the number alone will do. */
const SHORT_TIMES = 'secChoice';
/** The languages whose letters need more room. */
const WIDE = /^(?:en-Brai|fa-Mani|zh-Bopo|sa-.*)$/;
/** Sources whose readers get most names from their browser. */
const NAMED_BY_BROWSERS = ['el', 'en-US', 'fa', 'ka', 'sat', 'th'];

/** What a language calls the others. Browsers know many names in some languages, whose folders lack them. */
function namesIn(source: string): Texts {
  if (!NAMED_BY_BROWSERS.includes(source)) return readTexts(`${source}/${NAMES_FILE}`);
  const names = languageNamesFor(source);
  return Object.fromEntries(allLanguages.map(({ code }) => [code, names.of(code) ?? code]));
}

/** The files of a language in its second spelling. Its own name is in catalog.ts, not in its names. */
export function inSpelling(lang: string): Map<string, Texts> {
  const [source, spell, beside = 'en-US'] = SPELLED[lang];
  const written = new Map(
    textFiles(`${source}/`).map((file) => {
      const same = readTexts(`${beside}/${file}`);
      return [
        file,
        mapTexts(readTexts(`${source}/${file}`), (text, key) => {
          if (key === SHORT_TIMES && WIDE.test(lang)) return '{seconds}';
          return key === DEVICE_WORDS ? text : spell(text, same[key]);
        }),
      ];
    }),
  );
  const { [lang]: _, ...names } = namesIn(source);
  return written.set(
    NAMES_FILE,
    mapTexts(names, (name) => spell(name)),
  );
}

if (process.argv[1]?.endsWith('writeSpellings.ts')) {
  for (const lang of Object.keys(SPELLED)) writeLanguage(lang, inSpelling(lang));
}
