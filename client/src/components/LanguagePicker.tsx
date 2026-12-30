// The language button in the main menu. The button never changes shape as languages are added; the
// menu does: a couple of rows today, a search box once the list is too long to take in at a glance.
// Choosing a language is a move: the current one holds a stone from the board, and the row under
// the pointer shows the same faint stone the board shows before a move.
import { type KeyboardEvent, type RefObject, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SiteLanguage } from '../i18n/catalog.ts';
import { useLang } from '../i18n/index.tsx';
import { isEnglish, languageFor, languages, numberLocales, type Lang } from '../i18n/languages.ts';
import { useLanguageNames, useLanguageSearch } from '../i18n/useLanguageNames.ts';
import { Icon } from './Studio.tsx';
import { useMenu } from './useMenu.ts';

/** Lists longer than this get a search box. */
const SEARCH_AFTER = 8;

/** Enter and Space click without a press count. */
const isByKeyboard = (click: { detail: number }) => click.detail === 0;

/** The button and, while it is open, its menu. */
export default function LanguagePicker() {
  const { lang, setLang, t } = useLang();
  const { isOpen, root, trigger, close, toggle } = useMenu();
  const list = useRef<HTMLDivElement>(null);
  const byKeyboard = useRef(false);
  const current = languageFor(lang);
  // In English too, so it can be found from a page in a language the visitor can't read.
  const title = isEnglish(lang) ? 'Language' : `${t('common.language')} / Language`;

  const choose = useCallback(
    (code: Lang, withKeyboard: boolean) => {
      setLang(code);
      close(withKeyboard);
    },
    [setLang, close],
  );

  return (
    <div
      className="lang-picker"
      ref={root}
      onKeyDown={(event) => {
        if (isOpen && event.key === 'Escape') close(true);
        else if (isOpen) moveFocus(event, list.current);
      }}
    >
      <button
        className="lang-trigger"
        ref={trigger}
        aria-label={title + t('common.separator') + current.name}
        title={title}
        aria-expanded={isOpen}
        onClick={(click) => {
          byKeyboard.current = isByKeyboard(click);
          toggle();
        }}
      >
        <Icon name="globe" />
        <span className="lang-name">{current.name}</span>
        <span className="lang-code">{current.short ?? lang.split('-')[0].toUpperCase()}</span>
      </button>
      {isOpen && <LanguageMenu list={list} byKeyboard={byKeyboard} onChoose={choose} />}
    </div>
  );
}

/** The keys that move from row to row. */
const ROW_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

/**
 * The row that one of these keys leads to, counted from the current one (-1 for none), or null if it stays.
 * From the search box, down goes to the first match and up to the last.
 */
function nextRow(key: string, at: number, rows: number, isTyping: boolean): number | null {
  if (key === 'ArrowDown') return (at + 1) % rows;
  if (key === 'ArrowUp') return at <= 0 ? rows - 1 : at - 1;
  if (isTyping) return null; // Home and End move within the text
  return key === 'Home' ? 0 : rows - 1;
}

/** The arrow keys, Home and End move the focus from row to row. */
function moveFocus(event: KeyboardEvent, list: HTMLElement | null) {
  if (!ROW_KEYS.includes(event.key)) return; // what is typed in the search box comes by here too
  const isTyping = event.target instanceof HTMLInputElement;
  const rows = [...(list?.querySelectorAll<HTMLElement>('button') ?? [])];
  const focused = rows.findIndex((row) => row === document.activeElement);
  // from outside the list, start at the current language
  const at = focused >= 0 || isTyping ? focused : rows.findIndex((row) => row.ariaPressed === 'true');
  const next = nextRow(event.key, at, rows.length, isTyping);
  if (next === null) return;
  event.preventDefault();
  rows[next]?.focus();
}

/** More rows than the menu shows at once. */
const SCREENFUL = 12;
const NONE_SEEN: ReadonlySet<string> = new Set();

/**
 * Tells of a row whether it is in sight or has been. Only then its name is drawn, in the font of its language: those of
 * all languages together are two megabytes, and Safari would load them for rows that nobody has scrolled to.
 */
function useRowsInSight(list: RefObject<HTMLElement | null>, found: readonly SiteLanguage[], opensAt: number) {
  const [seen, setSeen] = useState(NONE_SEEN);
  useEffect(() => {
    const watch = new IntersectionObserver(
      (rows) => {
        const codes = rows
          .filter((row) => row.isIntersecting)
          .map(({ target }) => (target as HTMLElement).dataset.code!);
        setSeen((before) => (codes.every((code) => before.has(code)) ? before : new Set([...before, ...codes])));
      },
      { root: list.current, rootMargin: '50% 0px' }, // a little ahead of the finger
    );
    for (const row of list.current?.children ?? []) watch.observe(row);
    return () => watch.disconnect();
  }, [list, found]);
  // the rows of the first drawing are known without looking, so no name changes its letters a moment later
  return (row: number): boolean => Math.abs(row - opensAt) < SCREENFUL || seen.has(found[row].code);
}

interface MenuProps {
  list: RefObject<HTMLDivElement | null>;
  /** it was opened with the keyboard */
  byKeyboard: RefObject<boolean>;
  onChoose: (code: Lang, withKeyboard: boolean) => void;
}

/** All languages, or those that match what is typed. */
function LanguageMenu({ list, byKeyboard, onChoose }: MenuProps) {
  const { lang, t } = useLang();
  const [typed, setTyped] = useState('');
  const menu = useRef<HTMLDivElement>(null);
  const search = useLanguageSearch();
  const found = useMemo(() => search.find(typed), [search, typed]);
  const names = useLanguageNames();
  const current = found.findIndex(({ code }) => code === lang);
  const isInSight = useRowsInSight(list, found, typed ? 0 : current);

  // Open at the current language. Safari draws a focus ring around anything focused from code, so
  // only the keyboard starts on the row itself; a mouse or finger puts the focus on the menu, which
  // shows none and still hears the arrow keys and Escape.
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (byKeyboard.current) return row?.focus();
    menu.current?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }, [list, byKeyboard]);

  function chooseFirst(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !found.length) return;
    // Choosing moves the focus to the button; without this the same key press would open it again.
    event.preventDefault();
    onChoose(found[0].code, true);
  }

  /** What the page calls each language, if that is another name, and whether its texts are a draft. */
  const notes = useMemo(() => {
    const inList = new Intl.ListFormat(numberLocales(lang), { type: 'unit', style: 'short' });
    const noteOn = ({ code, name, draft }: SiteLanguage): string => {
      const meaning = names.of(code);
      const parts = [meaning !== name && meaning, draft && t('common.draft')];
      return inList.format(parts.filter((part) => typeof part === 'string'));
    };
    return new Map(languages.map((language) => [language.code, noteOn(language)]));
  }, [lang, names, t]);

  return (
    <div className="lang-menu" ref={menu} tabIndex={-1} role="group" aria-label={t('common.chooseLanguage')}>
      {languages.length > SEARCH_AFTER && (
        <input
          type="search"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          onKeyDown={chooseFirst}
          aria-label={t('common.searchLanguages')}
          placeholder={t('common.searchLanguages')}
          autoComplete="off"
          spellCheck={false}
        />
      )}
      <div className="lang-list" ref={list}>
        {found.map((language, row) => (
          <LanguageRow
            key={language.code}
            {...{ language, onChoose }}
            isCurrent={row === current}
            isInSight={isInSight(row)}
            note={notes.get(language.code)}
          />
        ))}
      </div>
      {!found.length && <p role="status">{t('common.noMatchTryAnotherName')}</p>}
    </div>
  );
}

interface RowProps {
  language: SiteLanguage;
  isCurrent: boolean;
  /** its name is drawn */
  isInSight: boolean;
  note: string | undefined;
  onChoose: MenuProps['onChoose'];
}

/** One language: its own name, and a note in the language of the page. */
const LanguageRow = memo(({ language: { code, name }, isCurrent, isInSight, note, onChoose }: RowProps) => (
  <button
    data-code={code}
    aria-pressed={isCurrent}
    aria-label={isInSight ? undefined : `${name} ${note ?? ''}`} // what it will say then, for a list of all buttons
    onClick={(click) => onChoose(code, isByKeyboard(click))}
  >
    <svg className="stone black" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
    </svg>
    {/* dir="auto": a right-to-left name reads correctly inside a left-to-right row */}
    <b lang={isInSight ? code : undefined} dir="auto">
      {name}
    </b>
    {note && <small>{note}</small>}
  </button>
));
