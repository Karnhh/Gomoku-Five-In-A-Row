// Fonts for scripts that many devices cannot draw. The others use the site's font or the device's own.
import type { Lang } from './languages.ts';

/** A family declared in this folder's stylesheets, and a letter from it. */
const OWN_FONTS: Partial<Record<Lang, [family: string, letter: string]>> = {
  'egy-Egyp': ['Noto Sans Egyptian Hieroglyphs', '𓂋'],
  'sux-Xsux': ['Noto Sans Cuneiform', '𒅴'],
  'akk-Xsux': ['Noto Sans Cuneiform', '𒀝'],
  'th-x-laisue': ['Lai Sue Thai', 'ก'],
  sat: ['Noto Sans Ol Chiki', 'ᱚ'],
  'yua-Maya': ['Maya Blocks', 'ａ'],
  'och-x-early': ['Oracle Bone Early', '貞'],
  'och-x-late': ['Oracle Bone Late', '貞'],
  'got-Runr': ['Runes', 'ᚱ'],
  'ang-Runr': ['Runes', 'ᚱ'],
  'non-Runr-x-long': ['Runes', 'ᚱ'],
  'non-Runr-x-short': ['Runes', 'ᚱ'],
  'non-Runr-x-stavelos': ['Runes Staveless', 'ᚱ'],
  'non-Runr-x-medieval': ['Runes', 'ᚱ'],
  'sv-Runr-x-dalrunor': ['Runes Dalarna', 'ᚱ'],
};

/** Languages that need more than the Latin file of the site's font, which is split by script. */
const LETTERS: Partial<Record<Lang, string>> = { th: 'กa', vi: 'aữ', udm: 'aиӟ' };

/** A letter from every file of the site's font that a language needs. */
export const lettersOf = (lang: Lang) => LETTERS[lang] ?? 'a';

/** Fetches the files of the site's font that have these letters, in all its weights. */
export const loadSiteFont = (letters: string) =>
  Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 1em "IBM Plex Sans Thai"`, letters)));

/** Fetches the font a language needs, if any. Fails if it cannot: a page of empty boxes helps nobody. */
export async function loadOwnFont(lang: Lang): Promise<void> {
  if (!('fonts' in document)) return;
  if (LETTERS[lang]) await loadSiteFont(LETTERS[lang]).catch(() => undefined); // the device has these letters too
  const font = OWN_FONTS[lang];
  if (!font) return;
  // both weights, or the headings would stay empty a moment longer than the text
  const faces = await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 1em "${font[0]}"`, font[1])));
  if (!faces[0].length) throw new Error(`No font for ${lang}`);
}
