// The page's language and its texts. Components ask for a text by name, t('play.startGame'); the
// texts themselves are in locales/, one folder per language. The choice is saved in localStorage;
// the first visit follows the browser's language.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { keepTogether } from '@gomoku/shared/text';
import { format, type Values } from './format.ts';
import { LANG_STORAGE_KEY, type Lang } from './languages.ts';
import { loadMessages, messagesNow, partOf, type MessageKey } from './messages.ts';

export type { Lang, MessageKey, Values };
/** Gives the text with this name in the page's language, with its values filled in. */
export type Translate = (key: MessageKey, values?: Values) => string;

function translate(lang: Lang, key: MessageKey, values: Values = {}): string {
  const part = partOf(key);
  const messages = messagesNow(lang, part);
  // Not here yet: React shows the page's placeholder (Suspense) and draws it when they arrive.
  if (!messages) throw loadMessages(lang, part);
  // Numbers come back glued to their units ("5 ตัว", "15 × 15"), so no line breaks between them.
  return keepTogether(format(messages[key] ?? key, values, lang));
}

const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });

/** Holds the current language for everything inside it, and keeps the page's lang attribute and title in step. */
export function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setLangState] = useState(initial);
  const wanted = useRef(initial);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = translate(lang, 'common.siteTitle');
  }, [lang]);

  // The page keeps its language until the new one has arrived, so it never shows a mix or a gap.
  const setLang = useCallback((next: Lang) => {
    wanted.current = next;
    void Promise.all([loadMessages(next, 'main'), loadMessages(next, 'pages')]).then(
      () => {
        if (wanted.current !== next) return; // another language was chosen in the meantime
        setLangState(next);
        try {
          localStorage.setItem(LANG_STORAGE_KEY, next);
        } catch {
          /* storage unavailable */
        }
      },
      () => undefined, // offline: stay in the current language
    );
  }, []);

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

/** The current language, `t(key, values)` for its texts, and `num(n)` to write a number its way. */
export function useLang() {
  const { lang, setLang } = useContext(LangCtx);
  const t: Translate = useCallback((key, values) => translate(lang, key, values), [lang]);
  const num = useCallback((n: number) => n.toLocaleString(lang), [lang]);
  return { lang, setLang, t, num };
}
