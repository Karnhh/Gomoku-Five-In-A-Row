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
import { inIrulegi } from './basque/irulegi.ts';
import { inKaithi } from './bhojpuri/kaithi.ts';
import { inLatin as bhojpuriInLatin } from './bhojpuri/latin.ts';
import { inBasahan } from './bikol/basahan.ts';
import { withLongS } from './dutch/blackletter.ts';
import { inRoman } from './dzongkha/roman.ts';
import { inShavian } from './esperanto/shavian.ts';
import { inShorthand } from './french/shorthand.ts';
import { inKannada, inMalayalam, inModi } from './konkani/brahmic.ts';
import { inNawayathi } from './konkani/nawayathi.ts';
import { inRomi } from './konkani/romi.ts';
import { inArabic as nuerInArabic } from './nuer/arabic.ts';
import { inDevanagari } from './punjabi/devanagari.ts';
import { inLatin as punjabiInLatin } from './punjabi/latin.ts';
import { inMahajani } from './punjabi/mahajani.ts';
import { inShahmukhi } from './punjabi/shahmukhi.ts';
import { withoutMarks } from './samoan/marks.ts';
import { toLatin as serbianInLatin } from './serbian/latin.ts';
import { toArabic, toLatin } from './tamazight/spelling.ts';
import { toLatin as dhivehiInLatin } from './thaana/spelling.ts';
import { inPhagsPa, inSoyombo, inZanabazar } from './tibetan/mongol.ts';
import { inWylie } from './tibetan/wylie.ts';
import { inMwangwego } from './tumbuka/mwangwego.ts';
import { inOldSpelling } from './tumbuka/oldSpelling.ts';
import { mapTexts, NAMES_FILE, readTexts, textFiles, writeLanguage, type Texts } from './textFiles.ts';

/** The language that has the texts, and what spells each of them. The English text shows where a sentence starts. */
export const SPELLED: Record<string, readonly [source: string, spell: (text: string, english?: string) => string]> = {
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
  'zgh-Latn': ['zgh-Tfng', toLatin],
  'zgh-Arab': ['zgh-Tfng', toArabic],
};

/** Looked for in the names a device gives its cameras, which are in the usual script. */
const DEVICE_WORDS = 'cameraSideWords';

/** The files of a language in its second spelling. Its own name is in catalog.ts, not in its names. */
export function inSpelling(lang: string): Map<string, Texts> {
  const [source, spell] = SPELLED[lang];
  const written = new Map(
    textFiles(`${source}/`).map((file) => {
      const english = readTexts(`en-US/${file}`);
      return [
        file,
        mapTexts(readTexts(`${source}/${file}`), (text, key) =>
          key === DEVICE_WORDS ? text : spell(text, english[key]),
        ),
      ];
    }),
  );
  const { [lang]: _, ...names } = readTexts(`${source}/${NAMES_FILE}`);
  return written.set(
    NAMES_FILE,
    mapTexts(names, (name) => spell(name)),
  );
}

if (process.argv[1]?.endsWith('writeSpellings.ts'))
  for (const lang of Object.keys(SPELLED)) writeLanguage(lang, inSpelling(lang));
