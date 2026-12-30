// The menu at the top of every page.
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import { preloadPage } from '../lazyPages.ts';
import { ONLINE_ENABLED } from '../online/flag.ts';
import LanguagePicker from './LanguagePicker.tsx';
import { Icon } from './Studio.tsx';
import ThemePicker from './ThemePicker.tsx';

/** The same in every language. */
const SITE_NAME = 'Gomoku';
/** The addresses under which games are played. */
const PLAYING = /^\/(multi|room|play)/;

/** The name of the site, its three parts, and the buttons for help, theme and language. */
export function SiteMenu({ isLearning }: { isLearning: boolean }) {
  const { t } = useLang();
  const { pathname, search } = useLocation();
  const menu = useMenuHeight();
  return (
    <nav className="nav" ref={menu}>
      <Brand />
      <div className="nav-links">
        <MenuLink to="/play" isActive={PLAYING.test(pathname)}>
          <Icon name="play" />
          {t('common.play')}
        </MenuLink>
        <MenuLink to="/analyze">
          <Icon name="analyze" />
          {t('common.analyze')}
        </MenuLink>
        <MenuLink to="/theory" isActive={isLearning}>
          <Icon name="learn" />
          {t('common.learn')}
        </MenuLink>
      </div>
      <Link className="guide" aria-label={t('common.help')} to={`/manual#${helpTopic(pathname, search)}`}>
        <Icon name="help" />
      </Link>
      <ThemePicker />
      <LanguagePicker />
    </nav>
  );
}

/**
 * The menu's real height (it changes with the screen, the language and the
 * safe area), kept in --nav-h so boards can be sized to fit the screen under it.
 */
function useMenuHeight() {
  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = menu.current;
    if (!nav) return;
    const tell = () =>
      document.documentElement.style.setProperty('--nav-h', `${Math.ceil(nav.getBoundingClientRect().height)}px`);
    tell();
    const watch = new ResizeObserver(tell);
    watch.observe(nav);
    return () => watch.disconnect();
  }, []);
  return menu;
}

/** The part of the manual about the page on screen. */
function helpTopic(pathname: string, search: string): string {
  const mode = new URLSearchParams(search);
  if (pathname.startsWith('/multi')) return 'multi';
  if (pathname.startsWith('/room')) return 'online';
  if (pathname === '/play') {
    if (ONLINE_ENABLED && mode.has('online')) return 'online';
    return mode.has('bot') ? 'bot' : 'play';
  }
  return pathname === '/analyze' ? 'next' : 'nav';
}

interface MenuLinkProps {
  to: string;
  /** also marked on other pages of the same kind */
  isActive?: boolean;
  children: ReactNode;
}

/** A menu item that starts loading its page as soon as a pointer, a finger or the keyboard reaches it. */
function MenuLink({ to, isActive, children }: MenuLinkProps) {
  const { lang } = useLang();
  const warm = () => void preloadPage(to, lang);
  return (
    <NavLink
      to={to}
      className={cx('link', isActive && 'active')}
      onPointerEnter={warm}
      onFocus={warm}
      onTouchStart={warm}
    >
      {children}
    </NavLink>
  );
}

/**
 * The mark of the first site: a black and a white stone side by side, now lit like
 * the stones on the board (top-left highlight, deep rim, a soft shadow under each).
 */
function Brand() {
  const { t } = useLang();
  const home = t('common.gomokuHome');
  // whoever steers the computer by voice says the name that is on the screen, so it is always part of the label
  const label = home.includes(SITE_NAME) ? home : SITE_NAME + t('common.separator') + home;
  return (
    <Link to="/" className="brand" aria-label={label}>
      <svg className="brand-stones" width="44" height="30" aria-hidden="true" viewBox="0 0 44 30">
        <defs>
          <radialGradient id="logo-shadow">
            <stop offset="0.35" stopColor="#000" stopOpacity="0.32" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="15.5" cy="25.5" rx="12" ry="4" fill="url(#logo-shadow)" />
        <ellipse cx="29.5" cy="26.5" rx="12" ry="4" fill="url(#logo-shadow)" />
        <circle className="logo-b" cx="14" cy="13.5" r="11.5" fill="url(#obsidian)" />
        <circle className="logo-w" cx="29" cy="15" r="11.5" fill="url(#shell)" />
      </svg>
      <span className="brand-text">{SITE_NAME}</span>
    </Link>
  );
}
