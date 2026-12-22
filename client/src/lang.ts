// The site's languages, which one to start in, and where the choice is saved. Kept apart from
// i18n.tsx so the start-up code can ask before any component exists.

/** One entry in the language menu. */
export interface Language {
  /** BCP 47 tag; a language written in two scripts gets one entry per script (pa-Guru, pa-Arab). */
  code: string;
  /** Its name in the language itself, so its readers can find it whatever the page is in. */
  name: string;
}

/** The menu lists these in order; the code of each is a valid Lang. */
export const languages = [
  { code: 'th', name: 'ไทย' },
  { code: 'en', name: 'English' },
] as const satisfies readonly Language[];

export type Lang = (typeof languages)[number]['code'];

/** The localStorage key that remembers the chosen language. */
export const LANG_STORAGE_KEY = 'gomoku-handbook-lang';

/** The language to start in: the one chosen on an earlier visit, else the browser's, else English. */
export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    const known = languages.find((l) => l.code === saved);
    if (known) return known.code;
  } catch {
    /* storage unavailable */
  }
  // Compare whole subtags: "fil" (Filipino) must not start in "fi" (Finnish).
  const browser = typeof navigator !== 'undefined' ? navigator.language.toLowerCase().split('-')[0] : 'th';
  return languages.find((l) => l.code === browser)?.code ?? 'en';
}

/** What a language is called in another one: languageName('en', 'th') is "อังกฤษ". Undefined if unknown. */
export function languageName(code: string, inLang: string): string | undefined {
  try {
    return new Intl.DisplayNames([inLang], { type: 'language', fallback: 'none' }).of(code);
  } catch {
    return undefined;
  }
}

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
  const rank = (l: T) => {
    if (plain(l.code) === query) return 0;
    const names = [l.name, ...readers.map((r) => languageName(l.code, r) ?? '')].map(plain);
    if (names.some((n) => n.startsWith(query))) return 1;
    return names.some((n) => n.includes(query)) ? 2 : 3;
  };
  return list
    .map((l) => ({ l, r: rank(l) }))
    .filter(({ r }) => r < 3)
    .sort((a, b) => a.r - b.r)
    .map(({ l }) => l);
}
