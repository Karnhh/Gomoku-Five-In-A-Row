// The heavier pages are separate files the browser loads on demand. This module
// can start those loads ahead of time (for the page being opened, on hovering a
// menu item, and for all of them once the browser is idle), so moving between
// pages never waits on the network or shows a loading screen.
import { lazy } from 'react';
import { keepEngine } from './ai-worker/client.ts';
import engineFile from './ai-worker/worker.ts?worker&url';
import { initialLang } from './i18n/languages.ts';
import { loadMessages } from './i18n/messages.ts';

/** The long texts of the learning pages and the manual, in the visitor's language. */
const pageTexts = () => loadMessages(initialLang(), 'pages');

const load = {
  theory: () => import('./pages/Theory.tsx'),
  analyze: () => import('./pages/Analyze.tsx'),
  multi: () => import('./pages/MultiPlay.tsx'),
  multiRoom: () => import('./pages/MultiRoom.tsx'),
};

/** The bot and the move advice. The development server has no single file to keep. */
const engine = async () => (import.meta.env.DEV ? undefined : keepEngine(engineFile));

/** The Theory page (loaded on demand). */
export const Theory = lazy(load.theory);
/** The Analyze page (loaded on demand). */
export const Analyze = lazy(load.analyze);
/** The 3–8 player setup page (loaded on demand). */
export const MultiPlay = lazy(load.multi);
/** An online 3–8 player room (loaded on demand). */
export const MultiRoom = lazy(load.multiRoom);

/** The loader for the page at this path, or null for pages that are part of the main file. */
function loaderFor(path: string): (() => Promise<unknown>) | null {
  if (path.startsWith('/theory')) return () => Promise.all([load.theory(), pageTexts()]);
  if (/^\/(patterns|manual|references)/.test(path)) return pageTexts;
  if (path.startsWith('/analyze')) return load.analyze;
  if (path.startsWith('/multi/')) return load.multiRoom;
  if (path.startsWith('/multi')) return load.multi;
  return null;
}

/**
 * Start loading the page at this path. Resolves once it is ready (at once for pages in
 * the main file) and never rejects: a failed load is retried when the page is opened.
 */
export function preloadPage(path: string): Promise<void> {
  const loader = loaderFor(path);
  return loader
    ? loader().then(
        () => undefined,
        () => undefined,
      )
    : Promise.resolve();
}

/** Load every page in the background once the browser has nothing else to do. */
export function preloadAllPages(): void {
  const all = () => [...Object.values(load), pageTexts, engine].forEach((l) => void l().catch(() => undefined));
  if ('requestIdleCallback' in window) window.requestIdleCallback(all, { timeout: 3000 });
  else setTimeout(all, 1200);
}
