// The page frame (menu, footer) and the routes. The heavier pages are loaded
// on demand (see lazyPages.ts), so the home page and the game pages stay small.
import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PageBoundary } from './components/PageBoundary.tsx';
import { SiteMenu } from './components/SiteMenu.tsx';
import { SitePaint } from './components/SitePaint.tsx';
import { PageSkeleton } from './components/Skeleton.tsx';
import { LearnNav } from './components/Studio.tsx';
import { useLang } from './i18n/index.tsx';
import { Analyze, Manual, MultiPlay, MultiRoom, Patterns, Play, References, Room, Theory } from './lazyPages.ts';
import { ONLINE_ENABLED } from './online/flag.ts';
import Home from './pages/Home.tsx';
import { scrollToPart } from './scrollToPart.ts';

declare const __SCENE_ADMIN__: boolean;
/** The scenery inspector, which the real site does not have. */
const AdminHome = __SCENE_ADMIN__ ? lazy(() => import('./scenery/AdminHome.tsx')) : null;

/** The pages that share the menu of the learning part. */
const LEARNING = ['/theory', '/patterns', '/manual', '/references'];

/** The whole site: menu, the page for the current URL, and the footer. */
export default function App() {
  const { t } = useLang();
  const { pathname } = useLocation();
  const isLearning = LEARNING.includes(pathname);
  useHoverOnceSeen();
  useStartOfPage();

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

/** A new page starts at the top; a link with an anchor (such as /manual#privacy) jumps to it. */
function useStartOfPage() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return scrollToPart(hash.slice(1));
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);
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
