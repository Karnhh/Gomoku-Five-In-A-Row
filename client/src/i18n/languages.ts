// Which language to start in, where the choice is saved, and how a language is written and counted.
// The list itself is in catalog.ts. To add a language, see locales/README.md.
import { allLanguages, availableLanguages, type Lang, type SiteLanguage } from './catalog.ts';

export { allLanguages, type Lang };
export type { Language } from './catalog.ts';

/** Set by vite.config.ts; absent in the tests, which see the live site's languages. */
declare const __DRAFT_LANGUAGES__: boolean | undefined;
const showDrafts = typeof __DRAFT_LANGUAGES__ !== 'undefined' && __DRAFT_LANGUAGES__;

/** What the menu offers, in this order. */
export const languages = availableLanguages(showDrafts);
/** Every language by its codes, drafts as well: the tests check their rules even when the menu hides them. */
const byCode = new Map<string, SiteLanguage>(
  allLanguages.flatMap((language: SiteLanguage) =>
    [language.code, ...(language.otherTags ?? [])].map((tag) => [tag, language] as const),
  ),
);

/** All that the site knows about a language. */
export function languageFor(code: Lang): SiteLanguage {
  const language = byCode.get(code);
  if (!language || (language.draft && !showDrafts)) throw new Error(`Language not available: ${code}`);
  return language;
}

/** The localStorage key that remembers the chosen language. */
export const LANG_STORAGE_KEY = 'gomoku-handbook-lang';

/** The countries that spell the American way; the rest of the English-speaking world is closer to British. */
const AMERICAN = ['US', 'PH', 'PR'];

/**
 * The site's language for a tag such as "de-AT", or "en", which older visits saved. Undefined if there is
 * none. A script or a spelling in the tag goes before the language alone. Never a draft.
 */
export function suited(tag: string): Lang | undefined {
  try {
    const locale = new Intl.Locale(tag);
    const { language, region = 'US', script } = locale.maximize();
    const english = AMERICAN.includes(region) ? 'en-US' : 'en-GB';
    const candidates = [
      ...[locale.toString(), locale.baseName, `${language}-${script}`, `${language}-${region}`],
      language === 'en' ? english : language,
    ];
    for (const code of candidates) {
      const match = byCode.get(code);
      if (match && !match.draft) return match.code;
    }
  } catch {
    // Invalid language tag.
  }
  return undefined;
}

/** The language to start in: the one chosen on an earlier visit, else the browser's, else English. */
export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    const exact = saved ? byCode.get(saved) : undefined;
    if (exact && (!exact.draft || showDrafts)) return exact.code;
    const known = saved && suited(saved);
    if (known) return known;
  } catch {
    /* storage unavailable */
  }
  return suited(typeof navigator === 'undefined' ? 'th' : navigator.language) ?? 'en-US';
}

/** American, British or any other English. */
export const isEnglish = (tag: string): boolean => tag.split('-')[0] === 'en';

/** Scripts written from right to left, living and ancient (ISO 15924). Safari says of Urdu "Aran", the Nastaliq hand. */
const RIGHT_TO_LEFT =
  'Adlm Arab Aran Armi Avst Chrs Cprt Elym Gara Hatr Hebr Hung Khar Lydi Mand Mani Mend Merc Mero Narb Nbat Nkoo Orkh Ougr Palm Phli Phlp Phnx Prti Rohg Samr Sarb Sidt Sogd Sogo Syrc Thaa Yezi';

/** Which way a language reads. The script decides, not the language: pa-Guru and pa-Arab differ. */
export function direction(code: string): 'ltr' | 'rtl' {
  const { script } = new Intl.Locale(code).maximize();
  return script && RIGHT_TO_LEFT.includes(script) ? 'rtl' : 'ltr';
}

/**
 * What to give Intl for a language: it takes the first one the browser knows. With the language alone,
 * a browser that lacks it would use the visitor's own, and write Arabic digits on a Friulian page.
 */
export const numberLocales = (code: string): string[] => {
  const like = byCode.get(code)?.numbersLike ?? 'en';
  // Browsers take th-x-laisue for Thai and would write 0–9, so a choice of digits goes first.
  return like.includes('-u-nu-') ? [like, 'en'] : [code, like, 'en'];
};
/** The same for plural rules. Safari has one form for Sanskrit, whose nouns have three, so `pluralsLike` goes first. */
export const pluralLocales = (code: string): string[] => [byCode.get(code)?.pluralsLike ?? code, 'en'];
