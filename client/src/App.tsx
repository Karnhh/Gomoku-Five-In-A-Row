// The page frame (menu, footer) and the routes. The heavier pages are loaded
// on demand (see lazyPages.ts), so the home page and the game pages stay small.
import { lazy, Suspense, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import LanguagePicker from './components/LanguagePicker.tsx';
import ThemePicker from './components/ThemePicker.tsx';
import { Icon, LearnNav } from './components/Studio.tsx';
import { PageBoundary } from './components/PageBoundary.tsx';
import { PageSkeleton } from './components/Skeleton.tsx';
import Home from './pages/Home.tsx';
import Play from './pages/Play.tsx';
import Room from './pages/Room.tsx';
import Manual from './pages/Manual.tsx';
import Patterns from './pages/Patterns.tsx';
import References from './pages/References.tsx';
import { ONLINE_ENABLED } from './online/flag.ts';
import { useLang } from './i18n/index.tsx';
import { Analyze, MultiPlay, MultiRoom, Theory, preloadPage } from './lazyPages.ts';
import { scrollToPart } from './scrollToPart.ts';

declare const __SCENE_ADMIN__: boolean;
const AdminHome = __SCENE_ADMIN__ ? lazy(() => import('./scenery/AdminHome.tsx')) : null;

/** A menu item that starts loading its page as soon as a pointer, a finger or the keyboard reaches it. */
function MenuLink({
  to,
  end,
  className,
  children,
}: {
  to: string;
  end?: boolean;
  className: string;
  children: ReactNode;
}) {
  const warm = () => void preloadPage(to);
  return (
    <NavLink to={to} end={end} className={className} onPointerEnter={warm} onFocus={warm} onTouchStart={warm}>
      {children}
    </NavLink>
  );
}

/** The part of the manual about the page on screen. */
function helpTopic(pathname: string, search: string): string {
  const mode = new URLSearchParams(search);
  if (pathname.startsWith('/multi')) return 'multi';
  if (pathname.startsWith('/room') || (pathname === '/play' && ONLINE_ENABLED && mode.has('online'))) return 'online';
  if (pathname === '/play') return mode.has('bot') ? 'bot' : 'play';
  return pathname === '/analyze' ? 'next' : 'nav';
}

/** The whole site: menu, the page for the current URL, and the footer. */
export default function App() {
  const { t } = useLang();
  const { pathname, search, hash } = useLocation();
  const learning = ['/theory', '/patterns', '/manual', '/references'].includes(pathname);
  const playing = /^\/(multi|room|play)/.test(pathname);
  const navRef = useRef<HTMLElement>(null);

  // The menu's real height (it changes with the screen, the language and the
  // safe area), kept in --nav-h so boards can be sized to fit the screen under it.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const set = () =>
      document.documentElement.style.setProperty('--nav-h', `${Math.ceil(nav.getBoundingClientRect().height)}px`);
    set();
    const watch = new ResizeObserver(set);
    watch.observe(nav);
    return () => watch.disconnect();
  }, []);

  // Hover effects start once a mouse or a hovering Apple Pencil is seen (a move
  // with no button pressed), so a finger tap on a phone never leaves one stuck.
  useEffect(() => {
    const seen = (e: PointerEvent) => {
      if ((e.pointerType === 'mouse' || e.pointerType === 'pen') && e.buttons === 0) {
        document.documentElement.classList.add('can-hover');
        window.removeEventListener('pointermove', seen);
      }
    };
    window.addEventListener('pointermove', seen, { passive: true });
    return () => window.removeEventListener('pointermove', seen);
  }, []);

  // a new page starts at the top; a link with an anchor (such as /manual#privacy) jumps to it
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    return scrollToPart(hash.slice(1));
  }, [pathname, hash]);

  return (
    <div className="app">
      <svg className="paint" width="0" height="0" aria-hidden="true">
        <defs>
          <radialGradient id="obsidian" cx="32%" cy="24%" r="75%">
            <stop stopColor="#555655" />
            <stop offset=".57" stopColor="#242525" />
            <stop offset="1" stopColor="#101111" />
          </radialGradient>
          <radialGradient id="shell" cx="32%" cy="22%" r="80%">
            <stop stopColor="white" />
            <stop offset=".64" stopColor="#faf8f1" />
            <stop offset="1" stopColor="#d3cabb" />
          </radialGradient>
          {/* the 3–8 player colors get the same lit-from-the-top-left glaze; each stop's color
              comes from the player's color variable in CSS (.glaze), so the themes still apply */}
          {[3, 4, 5, 6, 7, 8].map((p) => (
            <radialGradient key={p} id={`glaze-p${p}`} className={`glaze p${p}`} cx="32%" cy="24%" r="78%">
              <stop className="hi" />
              <stop className="mid" offset=".55" />
              <stop className="lo" offset="1" />
            </radialGradient>
          ))}
        </defs>
      </svg>
      <nav className="nav" ref={navRef}>
        <Link to="/" className="brand" aria-label={t('common.gomokuHome')}>
          {/* the mark of the first site: a black and a white stone side by side, now lit like
              the stones on the board (top-left highlight, deep rim, a soft shadow under each) */}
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
          <span className="brand-text">Gomoku</span>
        </Link>
        <div className="nav-links">
          <MenuLink to="/play" className={playing ? 'link active' : 'link'}>
            <Icon name="play" />
            {t('common.play')}
          </MenuLink>
          <MenuLink to="/analyze" className="link">
            <Icon name="analyze" />
            {t('common.analyze')}
          </MenuLink>
          <MenuLink to="/theory" className={learning ? 'link active' : 'link'}>
            <Icon name="learn" />
            {t('common.learn')}
          </MenuLink>
        </div>
        <Link className="guide" aria-label={t('common.help')} to={'/manual#' + helpTopic(pathname, search)}>
          <Icon name="help" />
        </Link>
        <ThemePicker />
        <LanguagePicker />
      </nav>
      {/* Moving between pages is a React transition, so the old page stays on screen until the
          new one is ready, and the new one then fades in whole (.route), footer included. The
          skeleton shows only if a page is opened before its file has arrived. */}
      <PageBoundary path={pathname}>
        <Suspense fallback={<PageSkeleton label={t('common.loading')} />}>
          <div className="route" key={pathname}>
            {learning && <LearnNav />}
            <Routes>
              <Route path="/" element={<Home />} />
              {AdminHome && <Route path="/admin" caseSensitive element={<AdminHome />} />}
              <Route path="/play" element={<Play />} />
              <Route path="/multi" element={<MultiPlay />} />
              <Route path="/multi/:code" element={ONLINE_ENABLED ? <MultiRoom /> : <Navigate to="/multi" replace />} />
              <Route path="/room/:code" element={ONLINE_ENABLED ? <Room /> : <Navigate to="/play" replace />} />
              <Route path="/manual" element={<Manual />} />
              <Route path="/theory" element={<Theory />} />
              <Route path="/patterns" element={<Patterns />} />
              <Route path="/analyze" element={<Analyze />} />
              <Route path="/references" element={<References />} />
              <Route path="*" element={<Home />} />
            </Routes>
            <footer className="footer">
              <span>{t('common.thisSiteIsEducationalAnd')}</span>
              <span className="footer-links">
                <Link to="/manual">{t('common.userManual')}</Link>
                <Link to="/manual#privacy">{t('common.whatWeRecord')}</Link>
                <Link to="/references">{t('common.seeReferences')}</Link>
              </span>
            </footer>
          </div>
        </Suspense>
      </PageBoundary>
    </div>
  );
}
