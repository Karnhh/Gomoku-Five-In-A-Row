// The page frame (menu, footer) and the routes. The heavier pages are loaded
// on demand (see lazyPages.ts), so the home page and the game pages stay small.
import { Suspense, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home.tsx';
import Play from './pages/Play.tsx';
import Room from './pages/Room.tsx';
import Manual from './pages/Manual.tsx';
import { ONLINE_ENABLED } from './online/flag.ts';
import Patterns from './pages/Patterns.tsx';
import References from './pages/References.tsx';
import { LangToggle, useLang } from './i18n.tsx';
import { Analyze, MultiPlay, MultiRoom, Theory, preloadPage } from './lazyPages.ts';
import { PageSkeleton } from './components/Skeleton.tsx';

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

/** The whole site: menu, the page for the current URL, and the footer. */
export default function App() {
  const { t } = useLang();
  const { pathname, hash } = useLocation();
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
    const id = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 0);
    return () => clearTimeout(id);
  }, [pathname, hash]);

  return (
    <div className="app">
      <nav className="nav" ref={navRef}>
        <Link to="/" className="brand" aria-label={t('หมากห้าตัว หน้าแรก', 'Gomoku home')}>
          <span className="brand-mark">
            <i className="b" />
            <i className="w" />
          </span>
          <span className="brand-text">{t('หมากห้าตัว', 'Gomoku')}</span>
        </Link>
        <div className="nav-links">
          <MenuLink to="/" end className="link home-link">
            {t('หน้าแรก', 'Home')}
          </MenuLink>
          <MenuLink to="/play" className="link">
            {t('เล่น', 'Play')}
          </MenuLink>
          <MenuLink to="/theory" className="link">
            {t('ทฤษฎี', 'Theory')}
          </MenuLink>
          <MenuLink to="/patterns" className="link">
            {t('รูปแบบหมาก', 'Patterns')}
          </MenuLink>
          <MenuLink to="/analyze" className="link">
            {t('ตาต่อไป', 'Next move')}
          </MenuLink>
        </div>
        <LangToggle />
      </nav>
      {/* Moving between pages is a React transition, so the old page stays on screen until the
          new one is ready, and the new one then fades in whole (.route), footer included. The
          skeleton shows only if a page is opened before its file has arrived. */}
      <Suspense fallback={<PageSkeleton label={t('กำลังโหลด…', 'Loading…')} />}>
        <div className="route" key={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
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
            <span>{t('เว็บนี้ทำขึ้นเพื่อการศึกษา ไม่ใช่เชิงพาณิชย์', 'This site is educational and non-commercial.')}</span>
            <span className="footer-links">
              <Link to="/manual">{t('คู่มือการใช้งาน', 'User manual')}</Link>
              <Link to="/manual#privacy">{t('ข้อมูลที่เว็บเก็บ', 'What we record')}</Link>
              <Link to="/references">{t('ดูแหล่งอ้างอิง →', 'See references →')}</Link>
            </span>
          </footer>
        </div>
      </Suspense>
    </div>
  );
}
