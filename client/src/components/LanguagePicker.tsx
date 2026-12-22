// The language button in the main menu. The button never changes shape as languages are added; the
// menu does: a couple of rows today, a search box once the list is too long to take in at a glance.
import { type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { languageName, languages, searchLanguages, type Lang } from '../lang.ts';
import { useLang } from '../i18n.tsx';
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
  const list = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);
  // Start on the current language, so the arrow keys work at once and a long list opens at it.
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  }, [open]);

  const current = languages.find((l) => l.code === lang)!;
  const found = searchLanguages(languages, typed, [lang, navigator.language, 'en']);

  function choose(code: Lang) {
    setLang(code);
    close();
    trigger.current?.focus();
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
      choose(found[0].code);
      return;
    }
    const rows = [...(list.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to =
      e.key === 'ArrowDown'
        ? (at + 1) % rows.length
        : e.key === 'ArrowUp'
          ? (Math.max(at, 0) - 1 + rows.length) % rows.length
          : typing
            ? -1
            : { Home: 0, End: rows.length - 1 }[e.key];
    if (to === undefined || !rows[to]) return;
    e.preventDefault();
    rows[to].focus();
  }

  return (
    <div className="lang-picker" ref={root} onKeyDown={onKeyDown}>
      <button
        className="lang-trigger"
        ref={trigger}
        // Both words, so it can be found from a page in a language the visitor can't read.
        aria-label={'ภาษา / Language · ' + current.name}
        title="ภาษา / Language"
        aria-expanded={open}
        onClick={() => {
          setTyped('');
          setOpen(!open);
        }}
      >
        <Icon name="globe" />
        <span className="lang-name">{current.name}</span>
        <span className="lang-code">{lang.split('-')[0].toUpperCase()}</span>
        <Icon name="down" />
      </button>
      {open && (
        <div className="lang-menu" role="group" aria-label={t('เลือกภาษา', 'Choose a language')}>
          {languages.length > SEARCH_AFTER && (
            <input
              type="search"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              aria-label={t('ค้นหาภาษา', 'Search languages')}
              placeholder={t('ค้นหาภาษา', 'Search languages')}
              autoComplete="off"
              spellCheck={false}
            />
          )}
          <div className="lang-list" ref={list}>
            {found.map((l) => {
              const meaning = languageName(l.code, lang);
              return (
                <button key={l.code} aria-pressed={l.code === lang} onClick={() => choose(l.code)}>
                  <span>
                    {/* dir="auto": a right-to-left name reads correctly inside a left-to-right row */}
                    <b lang={l.code} dir="auto">
                      {l.name}
                    </b>
                    {meaning && meaning !== l.name && <small>{meaning}</small>}
                  </span>
                  <Icon name="check" />
                </button>
              );
            })}
          </div>
          {!found.length && (
            <p role="status">{t('ไม่พบภาษานี้ ลองพิมพ์ชื่ออื่นหรือรหัสภาษา', 'No match. Try another name or a language code.')}</p>
          )}
        </div>
      )}
    </div>
  );
}
