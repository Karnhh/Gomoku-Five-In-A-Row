// Browser entry point: mounts the app inside the language provider and the router.
import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App.tsx';
import { LangProvider } from './i18n.tsx';
import { initialLang } from './lang.ts';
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
import { applyTheme, initialTheme } from './theme.ts';
import { animateDisclosures } from './disclosureMotion.ts';
applyTheme(initialTheme());
animateDisclosures();

/**
 * Fetch the fonts the first screen uses before anything is drawn, so the text never
 * appears in a stand-in font and then jumps to the real one. Thai readers also get
 * the Thai letters; the font files split by script, so only what is needed loads.
 */
function loadFonts(text = initialLang() === 'th' ? 'กa' : 'a'): Promise<unknown> {
  if (!('fonts' in document)) return Promise.resolve();
  const faces = ['400', '500', '600', '700'].map((w) => `${w} 1em "IBM Plex Sans Thai"`);
  faces.push('500 1em "IBM Plex Mono"');
  return Promise.all(faces.map((f) => document.fonts.load(f, text))).catch(() => undefined);
}

/** Give up waiting after this long: a slow network still gets a page, with a font swap at worst. */
const MAX_WAIT_MS = 600;

function start() {
  // A data router can block Back and Forward as well as in-app links during a game.
  const router = createBrowserRouter([{ path: '*', element: <App /> }]);
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <LangProvider>
        <RouterProvider router={router} />
      </LangProvider>
    </React.StrictMode>,
  );
  // Warm up local assets only. Check the photo service when the player needs it.
  preloadAllPages();
  setTimeout(() => void loadFonts('กa'), 1500);
}

// The first screen appears in one piece: its fonts and its page file first, then draw.
void Promise.race([
  Promise.all([loadFonts(), preloadPage(location.pathname)]),
  new Promise((done) => setTimeout(done, MAX_WAIT_MS)),
]).then(start);
