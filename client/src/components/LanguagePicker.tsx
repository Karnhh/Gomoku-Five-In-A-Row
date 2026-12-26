// The language button in the main menu. The button never changes shape as languages are added; the
// menu does: a couple of rows today, a search box once the list is too long to take in at a glance.
// Choosing a language is a move: the current one holds a stone from the board, and the row under
// the pointer shows the same faint stone the board shows before a move.
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { languageFor, languageName, languages, numberLocales, type Lang } from '../i18n/languages.ts';
import { LanguageSearch } from '../i18n/languageSearch.ts';
import { useLang } from '../i18n/index.tsx';
import { Icon } from './Studio.tsx';
import { useDismiss } from './useDismiss.ts';

/** Lists longer than this get a search box. */
const SEARCH_AFTER = 8;

export default function LanguagePicker() {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const byKeyboard = useRef(false);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);
  // Open at the current language. Safari draws a focus ring around anything focused from code, so
  // only the keyboard starts on the row itself; a mouse or finger puts the focus on the menu, which
  // shows none and still hears the arrow keys and Escape.
  useEffect(() => {
    if (!open) return;
    const row = list.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (byKeyboard.current) return row?.focus();
    menu.current?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }, [open]);

  const current = languageFor(lang);
  // In English too, so it can be found from a page in a language the visitor can't read.
  const title = lang.split('-')[0] === 'en' ? 'Language' : t('common.language') + ' / Language';
  // Build the search index only while the menu is in use. Typing reuses all names and formatters.
  const menuData = useMemo(() => {
    if (!open) return null;
    const named = languages.map((l) => ({
      ...l,
      meaning: l.code === 'egy-Egyp' ? t('common.ancientEgyptian') : (l.meaning ?? languageName(l.code, lang)),
    }));
    return {
      search: new LanguageSearch(named, [lang, navigator.language, 'en']),
      notes: new Intl.ListFormat(numberLocales(lang), { type: 'unit', style: 'short' }),
    };
  }, [open, lang, t]);
  const found = menuData?.search.find(typed) ?? [];

  function choose(code: Lang, keyboard: boolean) {
    setLang(code);
    close();
    if (keyboard) trigger.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!open) return;
    if (e.key === 'Escape') {
      close();
      trigger.current?.focus();
      return;
    }
    const typing = e.target instanceof HTMLInputElement;
    if (typing && e.key === 'Enter' && !e.nativeEvent.isComposing && found.length) {
      // Choosing moves the focus to the button; without this the same key press would open it again.
      e.preventDefault();
      choose(found[0].code, true);
      return;
    }
    const rows = [...(list.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    const focused = rows.indexOf(document.activeElement as HTMLElement);
    // From the search box, down goes to the first match and up to the last; from the menu itself,
    // both start at the current language.
    const at = focused >= 0 || typing ? focused : rows.findIndex((row) => row.ariaPressed === 'true');
    let to: number;
    if (e.key === 'ArrowDown') to = at + 1;
    else if (e.key === 'ArrowUp') to = at < 0 ? rows.length - 1 : at - 1;
    else if (e.key === 'Home' && !typing) to = 0;
    else if (e.key === 'End' && !typing) to = rows.length - 1;
    else return;
    e.preventDefault();
    rows.at(to % rows.length)?.focus();
  }

  return (
    <div className="lang-picker" ref={root} onKeyDown={onKeyDown}>
      <button
        className="lang-trigger"
        ref={trigger}
        aria-label={title + t('common.separator') + current.name}
        title={title}
        aria-expanded={open}
        onClick={(e) => {
          byKeyboard.current = e.detail === 0; // Enter and Space click without a press count
          setTyped('');
          setOpen(!open);
        }}
      >
        <Icon name="globe" />
        <span className="lang-name">{current.name}</span>
        <span className="lang-code">{current.short ?? lang.split('-')[0].toUpperCase()}</span>
      </button>
      {menuData && (
        <div className="lang-menu" ref={menu} tabIndex={-1} role="group" aria-label={t('common.chooseLanguage')}>
          {languages.length > SEARCH_AFTER && (
            <input
              type="search"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              aria-label={t('common.searchLanguages')}
              placeholder={t('common.searchLanguages')}
              autoComplete="off"
              spellCheck={false}
            />
          )}
          <div className="lang-list" ref={list}>
            {found.map((l) => {
              const meaning = l.meaning;
              const notes = [meaning !== l.name && meaning, l.draft && t('common.draft')].filter(
                (note) => typeof note === 'string',
              );
              return (
                <button key={l.code} aria-pressed={l.code === lang} onClick={(e) => choose(l.code, e.detail === 0)}>
                  <svg className="stone black" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9.5" />
                  </svg>
                  {/* dir="auto": a right-to-left name reads correctly inside a left-to-right row */}
                  <b lang={l.code} dir="auto">
                    {l.name}
                  </b>
                  {notes.length > 0 && <small>{menuData.notes.format(notes)}</small>}
                </button>
              );
            })}
          </div>
          {!found.length && <p role="status">{t('common.noMatchTryAnotherName')}</p>}
        </div>
      )}
    </div>
  );
}
