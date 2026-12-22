// Fonts for scripts that many devices cannot draw. The others use the site's font or the device's own.
import type { Lang } from './languages.ts';

/** A family declared in this folder's stylesheets, and a letter from it. */
const OWN_FONTS: Partial<Record<Lang, [family: string, letter: string]>> = {
  'egy-Egyp': ['Noto Sans Egyptian Hieroglyphs', '𓂋'],
};

/** Fetches the font a language needs, if any. Fails if it cannot: a page of empty boxes helps nobody. */
export async function loadOwnFont(lang: Lang): Promise<void> {
  const font = OWN_FONTS[lang];
  if (!font || !('fonts' in document)) return;
  const faces = await document.fonts.load(`1em "${font[0]}"`, font[1]);
  if (!faces.length) throw new Error(`No font for ${lang}`);
}
