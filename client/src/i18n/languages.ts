// Which language to start in, where the choice is saved, and how a language is named, written and counted.
// The list itself is in catalog.ts. To add a language, see locales/README.md.
import { allLanguages, availableLanguages, type Lang, type SiteLanguage } from './catalog.ts';
import { NAMES_IN_RUNES } from './runes/names.ts';

export { allLanguages, type Lang };
export type { Language } from './catalog.ts';

/** Set by vite.config.ts; absent in the tests, which see the live site's languages. */
declare const __DRAFT_LANGUAGES__: boolean | undefined;
const showDrafts = typeof __DRAFT_LANGUAGES__ !== 'undefined' && __DRAFT_LANGUAGES__;

/** What the menu offers, in this order. */
export const languages = availableLanguages(showDrafts);
// Tests validate the locale rules of drafts even when the menu hides them.
const byCode = new Map<string, SiteLanguage>(allLanguages.map((language) => [language.code, language]));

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
    const fallback = language === 'en' ? (AMERICAN.includes(region) ? 'en-US' : 'en-GB') : language;
    const candidates = [locale.toString(), locale.baseName, `${language}-${script}`, `${language}-${region}`, fallback];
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
  return suited(typeof navigator !== 'undefined' ? navigator.language : 'th') ?? 'en-US';
}

/** Scripts written from right to left, living and ancient (ISO 15924). */
const RIGHT_TO_LEFT =
  'Adlm Arab Armi Avst Chrs Cprt Elym Gara Hatr Hebr Hung Khar Lydi Mand Mani Mend Merc Mero Narb Nbat Nkoo Orkh Ougr Palm Phli Phlp Phnx Prti Rohg Samr Sarb Sidt Sogd Sogo Syrc Thaa Yezi';

/** Which way a language reads. The script decides, not the language: pa-Guru and pa-Arab differ. */
export function direction(code: string): 'ltr' | 'rtl' {
  const { script } = new Intl.Locale(code).maximize();
  return script && RIGHT_TO_LEFT.includes(script) ? 'rtl' : 'ltr';
}

// The browser may not support the reader's language. Cache that result too.
const displayNames = new Map<string, Intl.DisplayNames | undefined>();

function namesFor(reader: string) {
  if (!displayNames.has(reader)) {
    const supported = Intl.DisplayNames.supportedLocalesOf(reader).length > 0;
    displayNames.set(
      reader,
      supported ? new Intl.DisplayNames([reader], { type: 'language', fallback: 'none' }) : undefined,
    );
  }
  return displayNames.get(reader);
}

/** What a language is called in another one: languageName('en', 'th') is "อังกฤษ". Undefined if unknown. */
export function languageName(code: string, inLang: string): string | undefined {
  const names = byCode.get(code)?.names;
  const ours = names?.[inLang] ?? NAMES_IN_RUNES[inLang]?.[code] ?? names?.[inLang.split('-')[0]];
  if (ours) return ours;
  try {
    return namesFor(inLang)?.of(code);
  } catch {
    return undefined;
  }
}

/**
 * What to give Intl for a language: it takes the first one the browser knows. With the language alone,
 * a browser that lacks it would use the visitor's own, and write Arabic digits on a Friulian page.
 */
export const numberLocales = (code: string): string[] => {
  const like = byCode.get(code)?.numbersLike ?? 'en';
  // Browsers take th-x-laisue for Thai and would write 0–9, so its own choice of digits goes first.
  return like.startsWith(code.split('-x-')[0] + '-') ? [like, 'en'] : [code, like, 'en'];
};
/** The same for plural rules. */
export const pluralLocales = (code: string): string[] => [code, byCode.get(code)?.pluralsLike ?? 'en', 'en'];
