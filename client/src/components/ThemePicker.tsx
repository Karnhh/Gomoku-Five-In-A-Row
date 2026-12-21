// Theme controls in the main menu.
import { useEffect, useRef, useState } from 'react';
import { SlidingChoices } from './SlidingChoices.tsx';
import { choices, seasonFor, festivalFor, type Festival } from '../scenery/calendar.ts';
import { changeScenery, useScenery, useLocalDay, useReducedMotion } from '../scenery/preferences.ts';
import { applyTheme, darkScreen, initialTheme, rememberTheme } from '../theme.ts';
import { useLang } from '../i18n.tsx';

/** Saves explicit choices and follows system changes only while the system option is selected. */
export default function ThemePicker() {
  const { t } = useLang();
  const [theme, setTheme] = useState(initialTheme);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const prefs = useScenery();
  const today = useLocalDay();
  const reduced = useReducedMotion();
  const minimal = prefs.choice === 'minimal';
  const active = !minimal && prefs.festivals ? festivalFor(today) : undefined;
  const festivalNames: Record<Festival, string> = {
    'new-year': t('ปีใหม่', 'New Year'),
    'chinese-new-year': t('ตรุษจีน', 'Chinese New Year'),
    valentine: t('วาเลนไทน์', 'Valentine’s Day'),
    songkran: t('สงกรานต์', 'Songkran'),
    tanabata: t('ทานาบาตะ', 'Tanabata'),
    halloween: t('ฮาโลวีน', 'Halloween'),
    'loy-krathong': t('ลอยกระทง', 'Loy Krathong'),
    christmas: t('คริสต์มาส', 'Christmas'),
  };
  const names = {
    auto: t('อัตโนมัติ', 'Auto'),
    spring: t('ใบไม้ผลิ', 'Spring'),
    summer: t('ร้อน', 'Summer'),
    autumn: t('ใบไม้ร่วง', 'Autumn'),
    winter: t('หนาว', 'Winter'),
    minimal: t('เรียบง่าย', 'Minimal'),
  };
  const labels = {
    system: t('ตามระบบ', 'System'),
    light: t('สว่าง', 'Light'),
    dark: t('มืด', 'Dark'),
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
          <div className="theme-head">
            <strong>{t('รูปลักษณ์', 'Appearance')}</strong>
            <button
              className="theme-close"
              aria-label={t('ปิด', 'Close')}
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              ×
            </button>
          </div>
          <SlidingChoices role="group" aria-label={title}>
            {(['system', 'light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                aria-pressed={theme === mode}
                onClick={() => {
                  setTheme(mode);
                  rememberTheme(mode);
                }}
              >
                {labels[mode]}
              </button>
            ))}
          </SlidingChoices>
          <strong>{t('ฉากพื้นหลัง', 'Scenery')}</strong>
          <div className="scene-grid" role="group" aria-label={t('ฉากพื้นหลัง', 'Scenery')}>
            {choices.map((c) => (
              <button key={c} aria-pressed={prefs.choice === c} onClick={() => changeScenery({ choice: c })}>
                <span aria-hidden="true" className="scene-sample" data-sample={c === 'auto' ? seasonFor(today) : c} />
                {names[c]}
              </button>
            ))}
          </div>
          <label>
            <span>
              {t('เทศกาลพิเศษ', 'Festival scenes')}
              {active && <small className="festival-name">{festivalNames[active]}</small>}
            </span>
            <input
              type="checkbox"
              role="switch"
              disabled={minimal}
              checked={!minimal && prefs.festivals}
              onChange={(e) => changeScenery({ festivals: e.target.checked })}
            />
          </label>
          <label>
            {t('ภาพเคลื่อนไหว', 'Animations')}
            <input
              type="checkbox"
              role="switch"
              disabled={minimal || reduced}
              checked={!minimal && !reduced && prefs.motion}
              onChange={(e) => changeScenery({ motion: e.target.checked })}
            />
          </label>
          {reduced && <small>{t('อุปกรณ์เปิดโหมดลดการเคลื่อนไหวอยู่', 'Reduce Motion is enabled on this device.')}</small>}
        </div>
      )}
    </div>
  );
}
