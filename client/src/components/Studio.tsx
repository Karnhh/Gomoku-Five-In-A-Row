// Shared navigation for the main menu, play modes and learning pages.
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useLang } from '../i18n.tsx';
import { ONLINE_ENABLED } from '../online/flag.ts';

const paths = {
  play: 'M4 4h16v16H4z M4 12h16M12 4v16 M8 8h.01 M16 16h.01',
  analyze: 'M10 3a7 7 0 1 0 .01 14A7 7 0 0 0 10 3 M15 15l6 6 M7 10h6M10 7v6',
  learn: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  pause: 'M8 5v14M16 5v14',
  resume: 'M6 4l13 8-13 8z',
  help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14 M12 17h.01',
};

/** Decorative icon. The enclosing link or button supplies its accessible name. */
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

/** Links between the four sections of Learn. */
export function LearnNav() {
  const { t } = useLang();
  return (
    <nav className="learn-nav" aria-label={t('เรียนรู้', 'Learn')}>
      <NavLink to="/theory">{t('ทฤษฎี', 'Theory')}</NavLink>
      <NavLink to="/patterns">{t('รูปแบบหมาก', 'Patterns')}</NavLink>
      <NavLink to="/manual">{t('คู่มือ', 'Help')}</NavLink>
      <NavLink to="/references">{t('อ้างอิง', 'References')}</NavLink>
    </nav>
  );
}

/** Switches modes in place on the two-player page and links back to it from multiplayer. */
export function Modes({ mode, change }: { mode: 'local' | 'online' | 'multi'; change?: (online: boolean) => void }) {
  const { t } = useLang();
  return (
    <div className="seg modes" role="group" aria-label={t('โหมดเกม', 'Game mode')}>
      {change ? (
        <button aria-pressed={mode === 'local'} className={mode === 'local' ? 'on' : ''} onClick={() => change(false)}>
          {t('2 คน', '2 players')}
        </button>
      ) : (
        <Link to="/play">{t('2 คน', '2 players')}</Link>
      )}
      {ONLINE_ENABLED &&
        (change ? (
          <button
            aria-pressed={mode === 'online'}
            className={mode === 'online' ? 'on' : ''}
            onClick={() => change(true)}
          >
            {t('ออนไลน์', 'Online')}
          </button>
        ) : (
          <Link to="/play?online=1">{t('ออนไลน์', 'Online')}</Link>
        ))}
      <Link aria-current={mode === 'multi' ? 'page' : undefined} className={mode === 'multi' ? 'on' : ''} to="/multi">
        {t('3–8 คน', '3–8 players')}
      </Link>
    </div>
  );
}

/** Tracks the visible section and highlights its link in the table of contents. */
export function Contents({ items }: { items: [string, string][] }) {
  const { t } = useLang();
  const [active, setActive] = useState('');
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.t-section'));
    const update = () =>
      setActive(
        sections.filter((el) => el.getBoundingClientRect().top < window.innerHeight * 0.35).pop()?.id ??
          sections[0]?.id ??
          '',
      );
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <nav className={'index-nav ' + (expanded ? 'expanded' : '')}>
      <button className="btn" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? t('ปิด ×', 'Close ×') : t('สารบัญ ☰', 'Contents ☰')}
      </button>
      <div>
        {items.map(([id, label]) => (
          <a
            key={id}
            href={'#' + id}
            aria-current={active === id ? 'location' : undefined}
            onClick={() => setExpanded(false)}
          >
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
