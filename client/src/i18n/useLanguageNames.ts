// The names of the languages on a page, and the search of the language menu.
import { useEffect, useMemo, useState } from 'react';
import { useLang } from './index.tsx';
import { LanguageNames } from './languageNames.ts';
import { LanguageSearch } from './languageSearch.ts';
import { languages, suited } from './languages.ts';
import { messages } from './messages.ts';
import type { Messages } from './messageStore.ts';

/** What the page calls the languages. */
export function useLanguageNames(): LanguageNames {
  const { lang } = useLang();
  return useMemo(() => new LanguageNames(lang, messages.get(lang, 'main')), [lang]);
}

/**
 * Finds a language by its name in the page's language, in the browser's or in English. Null while the
 * menu is closed, so that nobody pays for an index they do not use.
 */
export function useLanguageSearch(open: boolean) {
  const names = useLanguageNames();
  const [browserTexts, setBrowserTexts] = useState<Messages>();

  // On a page in another language, the visitor's own is probably the one they are looking for.
  useEffect(() => {
    const own = open && suited(navigator.language);
    if (!own) return;
    let live = true;
    messages.load(own, 'main').then(
      (texts) => live && setBrowserTexts(texts),
      () => undefined, // offline: the menu works without these names
    );
    return () => {
      live = false;
    };
  }, [open]);

  return useMemo(() => {
    if (!open) return null;
    const readers = [names, new LanguageNames(navigator.language, browserTexts), new LanguageNames('en')];
    return new LanguageSearch(languages, readers);
  }, [open, names, browserTexts]);
}
