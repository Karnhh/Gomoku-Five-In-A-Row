// Loads the fonts a language needs before its text is shown. Scripts that every device can draw use the
// device's own font; catalog.ts names the others.
import { languageFor, type Lang } from './languages.ts';

/** The weights of the site's font, and those of a font for one script. */
const SITE_WEIGHTS = [400, 500, 600, 700];
const SCRIPT_WEIGHTS = [400, 700];

/** Fetches the files of a font that have these letters, in some of its weights. */
const load = (family: string, letters: string, weights: readonly number[]): Promise<FontFace[][]> =>
  Promise.all(weights.map((weight) => document.fonts.load(`${weight} 1em "${family}"`, letters)));

/** A letter from every file of the site's font that a language needs. */
export const lettersOf = (lang: Lang): string => languageFor(lang).letters ?? 'a';

/** Fetches the files of the site's font that have these letters, in all its weights. */
export const loadSiteFont = (letters: string): Promise<FontFace[][]> =>
  load('IBM Plex Sans Thai', letters, SITE_WEIGHTS);

/** Fetches the font a language needs, if any. Fails if it cannot: a page of empty boxes helps nobody. */
export async function loadOwnFont(lang: Lang): Promise<void> {
  if (!('fonts' in document)) return;
  const { letters, font } = languageFor(lang);
  if (letters) await loadSiteFont(letters).catch(() => undefined); // the device has these letters too
  if (!font) return;
  // both weights, or the headings would stay empty a moment longer than the text
  const [regular] = await load(font.family, font.letter, SCRIPT_WEIGHTS);
  if (!regular.length) throw new Error(`No font for ${lang}`);
}
