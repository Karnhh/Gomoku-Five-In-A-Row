// Loads the fonts a language needs before its text is shown. Scripts that every device can draw use the
// device's own font; catalog.ts names the others.
import { languageFor, type Lang } from './languages.ts';

/** A letter from every file of the site's font that a language needs. */
export const lettersOf = (lang: Lang) => languageFor(lang).letters ?? 'a';

/** Fetches the files of the site's font that have these letters, in all its weights. */
export const loadSiteFont = (letters: string) =>
  Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 1em "IBM Plex Sans Thai"`, letters)));

/** Fetches the font a language needs, if any. Fails if it cannot: a page of empty boxes helps nobody. */
export async function loadOwnFont(lang: Lang): Promise<void> {
  if (!('fonts' in document)) return;
  const { letters, font } = languageFor(lang);
  if (letters) await loadSiteFont(letters).catch(() => undefined); // the device has these letters too
  if (!font) return;
  // both weights, or the headings would stay empty a moment longer than the text
  const faces = await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 1em "${font.family}"`, font.letter)));
  if (!faces[0].length) throw new Error(`No font for ${lang}`);
}
