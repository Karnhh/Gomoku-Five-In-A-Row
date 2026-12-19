// Theme controls in the main menu.
import { useEffect, useRef, useState } from 'react';
import { applyTheme, darkScreen, initialTheme, rememberTheme } from '../theme.ts';
import { useLang } from '../i18n.tsx';

/** Saves explicit choices and follows system changes only while the system option is selected. */
export default function ThemePicker() {
  const { t } = useLang();
  const [theme, setTheme] = useState(initialTheme);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const labels = {
    system: t('ตามระบบ', 'System'),
    light: t('กระดาษ · สว่าง', 'Paper · Light'),
    dark: t('ถ่าน · มืด', 'Charcoal · Dark'),
  };
  const title = t('ธีม', 'Theme');
  useEffect(() => {
    const update = () => applyTheme(theme, trigger.current);
    update();
    if (theme !== 'system') return;
    darkScreen.addEventListener('change', update);
    return () => darkScreen.removeEventListener('change', update);
  }, [theme]);
  useEffect(() => {
    if (!open) return;
    function close(e: Event) {
      if (e.target instanceof Node && !root.current?.contains(e.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
    };
  }, [open]);
  return (
    <div
      className="theme-picker"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        className="theme-trigger"
        ref={trigger}
        aria-label={title + ' · ' + labels[theme]}
        aria-expanded={open}
        title={title}
        onClick={() => setOpen(!open)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="6" />
          <path fill="currentColor" stroke="none" d="M12 6a6 6 0 0 1 0 12Z" />
          <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
        </svg>
      </button>
      {open && (
        <div className="theme-choices" role="group" aria-label={title}>
          <b>{title}</b>
          {(['system', 'light', 'dark'] as const).map((mode) => (
            <button
              key={mode}
              aria-pressed={theme === mode}
              onClick={() => {
                setTheme(mode);
                rememberTheme(mode);
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              <i className={mode} />
              {labels[mode]}
              {theme === mode && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
