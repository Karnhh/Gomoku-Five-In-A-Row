// Fonts for scripts that many devices cannot draw. The others use the site's font or the device's own.
import type { Lang } from './languages.ts';

/** A family declared in this folder's stylesheets, and a letter from it. */
const OWN_FONTS: Partial<Record<Lang, [family: string, letter: string]>> = {
  'egy-Egyp': ['Noto Sans Egyptian Hieroglyphs', '𓂋'],
  'sux-Xsux': ['Noto Sans Cuneiform', '𒅴'],
  'akk-Xsux': ['Noto Sans Cuneiform', '𒀝'],
  'th-x-laisue': ['Lai Sue Thai', 'ก'],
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

/** Fetches the font a language needs, if any. Fails if it cannot: a page of empty boxes helps nobody. */
export async function loadOwnFont(lang: Lang): Promise<void> {
  const font = OWN_FONTS[lang];
  if (!font || !('fonts' in document)) return;
  // both weights, or the headings would stay empty a moment longer than the text
  const faces = await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 1em "${font[0]}"`, font[1])));
  if (!faces[0].length) throw new Error(`No font for ${lang}`);
}
