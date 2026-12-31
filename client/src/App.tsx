// The page frame (menu, footer) and the routes. The heavier pages are loaded
// on demand (see lazyPages.ts), so the home page and the game pages stay small.
import { lazy, Suspense, useEffect, useRef } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PageBoundary } from './components/PageBoundary.tsx';
import { SiteMenu } from './components/SiteMenu.tsx';
import { SitePaint } from './components/SitePaint.tsx';
import { PageSkeleton } from './components/Skeleton.tsx';
import { LearnNav } from './components/Studio.tsx';
import { isLesson } from './i18n/files.ts';
import { useLang } from './i18n/index.tsx';
import type { MessageKey } from './i18n/index.tsx';
import { Analyze, Manual, MultiPlay, MultiRoom, Patterns, Play, References, Room, Theory } from './lazyPages.ts';
import { ONLINE_ENABLED } from './online/flag.ts';
import Home from './pages/Home.tsx';
import { scrollToPart } from './scrollToPart.ts';

declare const __SCENE_ADMIN__: boolean;
/** The scenery inspector, which the real site does not have. */
const AdminHome = __SCENE_ADMIN__ ? lazy(() => import('./scenery/AdminHome.tsx')) : null;

/** The whole site: menu, the page for the current URL, and the footer. */
export default function App() {
  const { t } = useLang();
  const { pathname } = useLocation();
  const isLearning = isLesson(pathname); // these share the menu of the learning part
  useHoverOnceSeen();
  useStartOfPage();
  usePageTitle();

  return (
    <div className="app">
      <SitePaint />
      <SiteMenu isLearning={isLearning} />
      {/* Moving between pages is a React transition, so the old page stays on screen until the
          new one is ready, and the new one then fades in whole (.route), footer included. The
          skeleton shows only if a page is opened before its file has arrived. */}
      <PageBoundary path={pathname}>
        <Suspense fallback={<PageSkeleton label={t('common.loading')} />}>
          <div className="route" key={pathname}>
            {isLearning && <LearnNav />}
            <Pages />
            <SiteFooter />
          </div>
        </Suspense>
      </PageBoundary>
    </div>
  );
}

/** What the menus call the pages, by the first part of their addresses. */
const PAGE_NAMES: Partial<Record<string, MessageKey>> = {
  play: 'common.play',
  multi: 'common.play',
  room: 'common.play',
  analyze: 'common.analyze',
  theory: 'common.theory',
  patterns: 'common.patterns',
  manual: 'common.help',
  references: 'common.references',
};

/** The tab, the history and a screen reader tell the pages apart by their titles. */
function usePageTitle() {
  const { t } = useLang();
  const { pathname } = useLocation();
  const name = PAGE_NAMES[pathname.split('/')[1]];
  const site = t('common.siteTitle');
  const title = name ? t(name) + t('common.separator') + site : site;
  useEffect(() => {
    document.title = title;
  }, [title]);
}

/** The kinds of pointer that can be over something without touching it. */
const HOVERING = ['mouse', 'pen'];

/**
 * Hover effects start once a mouse or a hovering Apple Pencil is seen (a move
 * with no button pressed), so a finger tap on a phone never leaves one stuck.
 */
function useHoverOnceSeen() {
  useEffect(() => {
    const look = ({ pointerType, buttons }: PointerEvent) => {
      if (!HOVERING.includes(pointerType) || buttons !== 0) return;
      document.documentElement.classList.add('can-hover');
      window.removeEventListener('pointermove', look);
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => window.removeEventListener('pointermove', look);
  }, []);
}

/**
 * A new page starts at the top; a link with an anchor (such as /manual#privacy) jumps to it. So does a link to the page
 * that is open, for a reader who has scrolled on. Another way to play (/play?bot=1) leaves the page where it is.
 */
function useStartOfPage() {
  const location = useLocation(); // another object after every link, also after one to the same address
  const last = useRef(location);
  useEffect(() => {
    const { pathname, search, hash } = location;
    const hasOtherSearch = pathname === last.current.pathname && search !== last.current.search;
    last.current = location;
    if (hasOtherSearch) return undefined;
    if (hash) return scrollToPart(hash.slice(1));
    window.scrollTo(0, 0);
    return undefined;
  }, [location]);
}

/** The page of each address; an unknown one opens the home page. */
const Pages = () => (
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
);

/** What stands below every page. */
function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="footer">
      <span>{t('common.thisSiteIsEducationalAnd')}</span>
      <span className="footer-links">
        <Link to="/manual">{t('common.userManual')}</Link>
        <Link to="/manual#privacy">{t('common.whatWeRecord')}</Link>
        <Link to="/references">{t('common.seeReferences')}</Link>
      </span>
    </footer>
  );
}
