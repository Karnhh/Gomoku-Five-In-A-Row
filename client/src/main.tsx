// Browser entry point: mounts the app inside the language provider and the router.
import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App.tsx';
import { PageProblem } from './components/PageBoundary.tsx';
import { LangProvider, type Lang } from './i18n/index.tsx';
import { direction, initialLang } from './i18n/languages.ts';
import { lettersOf, loadOwnFont, loadSiteFont } from './i18n/fonts.ts';
import { messages } from './i18n/messages.ts';
import { preloadAllPages, preloadPage } from './lazyPages.ts';
// The fonts are served by this site, not loaded from Google: no visitor data goes to a third party.
import '@fontsource/ibm-plex-sans-thai/400.css';
import '@fontsource/ibm-plex-sans-thai/500.css';
import '@fontsource/ibm-plex-sans-thai/600.css';
import '@fontsource/ibm-plex-sans-thai/700.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles.css';
import './studio.css';
import './scenery/scenery.css';
import './scenery/seasons.css';
import './scenery/festivals.css';
import './i18n/more-letters.css';
import './i18n/rtl.css';
import './i18n/han.css';
import './i18n/korean.css';
import './i18n/ethiopic.css';
import './i18n/devanagari.css';
import './i18n/telugu.css';
import './i18n/ol-chiki.css';
import './i18n/georgian.css';
import './i18n/baoule.css';
import './i18n/cuneiform/cuneiform.css';
import './i18n/egyptian/egyptian.css';
import './i18n/lai-sue-thai/lai-sue-thai.css';
import './i18n/maya/maya.css';
import './i18n/oracle-bone/oracle-bone.css';
import './i18n/runes/runes.css';
import { applyTheme, initialTheme } from './theme.ts';
import { animateDisclosures } from './disclosureMotion.ts';
import { watchSmallWindow } from './smallWindow.ts';
import { ignoreStrayTaps } from './strayTap.ts';
import { keepFocusInView } from './focusInView.ts';
applyTheme(initialTheme());
ignoreStrayTaps();
keepFocusInView();
animateDisclosures();
watchSmallWindow();

/**
 * Fetch the fonts the first screen uses before anything is drawn, so the text never
 * appears in a stand-in font and then jumps to the real one. The font files split by script,
 * so only what the language needs loads.
 */
function loadFonts(letters: string): Promise<unknown> {
  if (!('fonts' in document)) return Promise.resolve();
  return Promise.all([loadSiteFont(letters), document.fonts.load('500 1em "IBM Plex Mono"', 'a')]).catch(
    () => undefined,
  );
}

/**
 * Safari can run this file before the stylesheet has arrived. Until then the browser knows none of the
 * fonts, so loading them does nothing, and text measured to fit a line gets the wrong width.
 */
function stylesheet(): Promise<unknown> {
  const late = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].filter((l) => !l.sheet);
  if (!late.length || document.readyState === 'complete') return Promise.resolve();
  const arrived = late.map((l) => new Promise((done) => l.addEventListener('load', done, { once: true })));
  // the window's own event comes last, also when the file could not be loaded
  const over = new Promise((done) => window.addEventListener('load', done, { once: true }));
  return Promise.race([Promise.all(arrived), over]);
}

/** Give up waiting after this long: a slow network still gets a page, with a font swap at worst. */
const MAX_WAIT_MS = 600;

function start(initial: Lang) {
  document.documentElement.dir = direction(initial); // before the first drawing, not after it
  // A data router can block Back and Forward as well as in-app links during a game.
  const router = createBrowserRouter([{ path: '*', element: <App />, errorElement: <PageProblem /> }]);
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <LangProvider initial={initial}>
        <RouterProvider router={router} />
      </LangProvider>
    </React.StrictMode>,
  );
  // Warm up local assets only. Check the photo service when the player needs it.
  preloadAllPages(initial);
  setTimeout(() => void loadFonts('กa'), 1500);
}

/** Loads the texts in the visitor's language, or in English if that download fails. */
async function loadTexts(lang: Lang): Promise<Lang> {
  try {
    await messages.load(lang, 'main');
    return lang;
  } catch {
    await messages.load('en-US', 'main');
    return 'en-US';
  }
}

// The first screen appears in one piece: its fonts, its page file and its texts first, then draw.
// Fonts and the page file may be late; without the texts and the stylesheet there is nothing to draw.
const initial = initialLang();
const styled = stylesheet();
const fonts = styled.then(() =>
  Promise.all([loadFonts(lettersOf(initial)), loadOwnFont(initial).catch(() => undefined)]),
);
void Promise.all([
  loadTexts(initial),
  styled,
  Promise.race([
    Promise.all([fonts, preloadPage(location.pathname, initial)]),
    styled.then(() => new Promise((done) => setTimeout(done, MAX_WAIT_MS))),
  ]),
]).then(
  ([lang]) => start(lang),
  () => {
    document.getElementById('root')!.textContent =
      'โหลดหน้าเว็บไม่สำเร็จ ลองโหลดใหม่ · Could not load the page. Reload to try again.';
  },
);
