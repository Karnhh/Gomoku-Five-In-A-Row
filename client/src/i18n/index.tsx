// The page's language and its texts. Components ask for a text by name, t('play.startGame'); the
// texts themselves are in locales/, one folder per language. The choice is saved in localStorage;
// the first visit follows the browser's language.
import {
  Fragment,
  createContext,
  createElement,
  useCallback,
  useContext,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { keepTogether } from '@gomoku/shared/text';
import { loadOwnFont } from './fonts.ts';
import { format, formatParts, writeList, writeNumber, type Values } from './format.ts';
import { LANG_STORAGE_KEY, type Lang } from './languages.ts';
import { markPage } from './markPage.ts';
import { bundleId, isLesson } from './files.ts';
import { messages, partOf, type MessageKey } from './messages.ts';
import { canReload } from '../newVersion.ts';

export type { Lang, MessageKey, Values };
/** Gives the text with this name in the page's language, with its values filled in. */
export type Translate = (key: MessageKey, values?: Values) => string;

/** The same for a text with bold words, or with a button or a link in the middle of a sentence. */
type TranslateRich = (key: MessageKey, values?: Record<string, ReactNode>) => ReactNode;

/** The parts a page waited for in vain, and why. Without this it would ask for them again, over and over. */
const failures = new Map<string, unknown>();

/** The text with this name, still with its marks. Throws while it is on its way: see Suspense. */
function message(lang: Lang, key: MessageKey): string {
  const part = partOf(key);
  const texts = messages.get(lang, part);
  if (texts) return texts[key] ?? key;
  const id = bundleId(lang, part);
  if (failures.has(id)) throw failures.get(id); // PageBoundary.tsx tells the visitor
  // Not here yet: React shows the page's placeholder (Suspense) and draws it when they arrive.
  throw messages.load(lang, part).catch((error) => void failures.set(id, error));
}

/** A finished text. Its numbers are glued to their units ("5 ตัว", "15 × 15"), so that no line breaks between them. */
const translate = (lang: Lang, key: MessageKey, values: Values = {}) =>
  keepTogether(format(message(lang, key), values, lang), lang);

/** The same with elements in it. */
function translateRich(lang: Lang, key: MessageKey, values: Record<string, ReactNode> = {}): ReactNode {
  const glue = (parts: ReactNode[]) =>
    parts.map((part) => (typeof part === 'string' ? keepTogether(part, lang) : part));
  const bold = (parts: ReactNode[]) => createElement('b', null, ...glue(parts));
  return createElement(Fragment, null, ...glue(formatParts<ReactNode>(message(lang, key), values, lang, bold)));
}

interface CurrentLanguage {
  lang: Lang;
  /** Changes the page to another language as soon as its texts are here, and remembers it. */
  setLang: (next: Lang) => void;
}

const LanguageContext = createContext<CurrentLanguage>({ lang: 'en-US', setLang: () => {} });

/** Holds the current language for everything inside it, and keeps the page's language, direction and title in step. */
export function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setLangState] = useState(initial);
  const wanted = useRef(initial);

  // Before the layout effects of the page, which measure texts in the font of the language.
  useInsertionEffect(() => {
    markPage(document.documentElement, lang);
    document.title = translate(lang, 'common.siteTitle');
  }, [lang]);

  // The page keeps its language until the new one has arrived, so it never shows a mix or a gap.
  const setLang = useCallback((next: Lang) => {
    const remember = (): boolean => {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, next);
        return true;
      } catch {
        return false; // storage unavailable
      }
    };
    wanted.current = next;
    const lessons = () => messages.load(next, 'pages');
    const needed: Promise<unknown>[] = [messages.load(next, 'main'), loadOwnFont(next)];
    // a game does not wait for the texts of the manual, nor stay in its language if only they are missing
    if (isLesson(location.pathname)) needed.push(lessons());
    void Promise.all(needed).then(
      () => {
        if (wanted.current !== next) return; // another language was chosen in the meantime
        setLangState(next);
        remember();
        lessons().catch(() => undefined); // the page that needs them asks again, and says if they do not come
      },
      async () => {
        // Offline: stay in the current language. The visitor may choose another one while this is found out.
        if (!(await canReload()) || wanted.current !== next) return;
        if (remember()) location.reload(); // otherwise the page would come back in the old language
      },
    );
  }, []);

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

/**
 * The current language, and its texts:
 *   t('play.easy')                                a text
 *   rich('manual.pressStartGame', { startGame })   a text with bold words, links or buttons in it
 *   num(3)                                        a number the way the language writes it: ۳ in
 *                                                 Persian. num(1.5, 1) always shows one decimal.
 *   list(['2', '3'])                              2, 3 with the comma of the language
 */
export function useLang() {
  const { lang, setLang } = useContext(LanguageContext);
  const t: Translate = useCallback((key, values) => translate(lang, key, values), [lang]);
  const rich: TranslateRich = useCallback((key, values) => translateRich(lang, key, values), [lang]);
  const num = useCallback((value: number, decimals?: number) => writeNumber(value, lang, decimals), [lang]);
  const list = useCallback((items: readonly string[]) => writeList(items, lang), [lang]);
  return { lang, setLang, t, rich, num, list };
}
