// Shared navigation for the main menu, play modes and learning pages.
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { lastOf } from '@gomoku/shared/lists';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { SlidingChoices } from './SlidingChoices.tsx';

/** The lines of every icon, in a box of 24 × 24. */
const ICONS = {
  play: 'M4 4h16v16H4z M4 12h16M12 4v16 M8 8h.01 M16 16h.01',
  analyze: 'M10 3a7 7 0 1 0 .01 14A7 7 0 0 0 10 3 M15 15l6 6 M7 10h6M10 7v6',
  learn: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  pause: 'M8 5v14M16 5v14',
  resume: 'M6 4l13 8-13 8z',
  undo: 'M8 5 3.5 9.5 8 14 M3.5 9.5H14a5 5 0 0 1 0 10H9',
  help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14 M12 17h.01',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3.5 9h17M3.5 15h17 M12 3q-4 4-4 9t4 9q4-4 4-9t-4-9',
};

/** Decorative icon. The enclosing link or button supplies its accessible name. */
export function Icon({ name }: { name: keyof typeof ICONS }) {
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
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Links between the four sections of Learn. */
export function LearnNav() {
  const { t } = useLang();
  return (
    <SlidingChoices as="nav" className="learn-nav" aria-label={t('common.learn')}>
      <NavLink to="/theory">{t('common.theory')}</NavLink>
      <NavLink to="/patterns">{t('common.patterns')}</NavLink>
      <NavLink to="/manual">{t('common.help')}</NavLink>
      <NavLink to="/references">{t('common.references')}</NavLink>
    </SlidingChoices>
  );
}

/** The four ways to play. */
type Mode = 'local' | 'online' | 'bot' | 'multi';

/** Switches modes in place on the two-player page and links back to it from multiplayer. */
export function Modes({ mode }: { mode: Mode }) {
  const { t } = useLang();
  const modes: [Mode, string, string][] = [
    ['local', '/play', t('common.twoPlayers')],
    ['online', '/play?online=1', t('common.online')],
    ['bot', '/play?bot=1', t('common.vsBot')],
    ['multi', '/multi', t('common.threeToEightPlayers')],
  ];
  return (
    <SlidingChoices className="modes" role="group" aria-label={t('common.gameMode')}>
      {modes
        .filter(([name]) => name !== 'online' || ONLINE_ENABLED)
        .map(([name, address, title]) => (
          <Link key={name} aria-current={mode === name ? 'page' : undefined} to={address}>
            {title}
          </Link>
        ))}
    </SlidingChoices>
  );
}

/** The section that is read is the last one that begins above this part of the screen. */
const READING_LINE = 0.35;

/** The id of the section being read. */
function useSectionInView(): string {
  const [section, setSection] = useState('');
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('.t-section')];
    const look = () => {
      const line = window.innerHeight * READING_LINE;
      const begun = sections.filter((element) => element.getBoundingClientRect().top < line);
      setSection((lastOf(begun) ?? sections[0])?.id ?? '');
    };
    look();
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, []);
  return section;
}

/** The table of contents, with the section being read highlighted. */
export function Contents({ items }: { items: [string, string][] }) {
  const { t } = useLang();
  const section = useSectionInView();
  const [isExpanded, setIsExpanded] = useState(false);
  return (
    <nav className={cx('index-nav', isExpanded && 'expanded')} aria-label={t('common.contents')}>
      <button className="btn" aria-expanded={isExpanded} onClick={() => setIsExpanded(!isExpanded)}>
        {isExpanded ? t('common.close') : t('common.contents')}
      </button>
      <div>
        {items.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={section === id ? 'location' : undefined}
            onClick={() => setIsExpanded(false)}
          >
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
