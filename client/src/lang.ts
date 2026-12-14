// Which language to start in, and where the choice is saved. Kept apart from i18n.tsx
// so the start-up code can ask before any component exists.

/** The site's languages. */
export type Lang = 'th' | 'en';

/** The localStorage key that remembers the chosen language. */
export const LANG_STORAGE_KEY = 'gomoku-handbook-lang';

/** The language to start in: the one chosen on an earlier visit, else the browser's. */
export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'th' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language : 'th';
  return nav.toLowerCase().startsWith('th') ? 'th' : 'en';
}
