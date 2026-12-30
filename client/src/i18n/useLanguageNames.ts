// The names of the languages on a page, and the search of the language menu.
import { useEffect, useMemo, useState } from 'react';
import { useLang } from './index.tsx';
import { LanguageNames } from './languageNames.ts';
import { LanguageSearch } from './languageSearch.ts';
import type { SiteLanguage } from './catalog.ts';
import { languages, suited } from './languages.ts';
import { messages } from './messages.ts';
import type { Messages } from './messageStore.ts';

/** What the page calls the languages. */
export function useLanguageNames(): LanguageNames {
  const { lang } = useLang();
  return useMemo(() => new LanguageNames(lang, messages.get(lang, 'main')), [lang]);
}

/** Finds a language by its name in the page's language, in the browser's or in English. */
export function useLanguageSearch(): LanguageSearch<SiteLanguage> {
  const { lang } = useLang();
  const names = useLanguageNames();
  const [browserTexts, setBrowserTexts] = useState<Messages>();

  // On a page in another language, the visitor's own is probably the one they are looking for.
  useEffect(() => {
    const own = suited(navigator.language);
    if (!own || own === lang) return; // then the names of the page are the visitor's own
    let isCurrent = true;
    messages.load(own, 'main').then(
      (texts) => isCurrent && setBrowserTexts(texts),
      () => undefined, // offline: the menu works without these names
    );
    return () => {
      isCurrent = false;
    };
  }, [lang]);

  return useMemo(() => {
    const readers = [names, new LanguageNames(navigator.language, browserTexts), new LanguageNames('en')];
    return new LanguageSearch(languages, readers);
  }, [names, browserTexts]);
}
