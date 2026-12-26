// Every page but the first one is a file of its own that the browser loads on demand. This module
// can start those loads ahead of time (for the page being opened, on hovering a
// menu item, and for all of them once the browser is idle), so moving between
// pages never waits on the network or shows a loading screen.
import { lazy } from 'react';
import { keepEngine } from './ai-worker/client.ts';
import engineFile from './ai-worker/worker.ts?worker&url';
import type { Lang } from './i18n/languages.ts';
import { messages } from './i18n/messages.ts';

const learning = {
  theory: () => import('./pages/Theory.tsx'),
  manual: () => import('./pages/Manual.tsx'),
  patterns: () => import('./pages/Patterns.tsx'),
  references: () => import('./pages/References.tsx'),
};

const load = {
  play: () => import('./pages/Play.tsx'),
  room: () => import('./pages/Room.tsx'),
  analyze: () => import('./pages/Analyze.tsx'),
  multi: () => import('./pages/MultiPlay.tsx'),
  multiRoom: () => import('./pages/MultiRoom.tsx'),
};

/** The bot and the move advice. The development server has no single file to keep. */
const engine = async () => (import.meta.env.DEV ? undefined : keepEngine(engineFile));

export const Theory = lazy(learning.theory);
export const Manual = lazy(learning.manual);
export const Patterns = lazy(learning.patterns);
export const References = lazy(learning.references);
export const Play = lazy(load.play);
export const Room = lazy(load.room);
export const Analyze = lazy(load.analyze);
export const MultiPlay = lazy(load.multi);
export const MultiRoom = lazy(load.multiRoom);

/** Load a learning page and its translation in parallel. */
function loaderFor(path: string, lang: Lang): (() => Promise<unknown>) | null {
  for (const [name, page] of Object.entries(learning)) {
    if (path.startsWith('/' + name)) return () => Promise.all([page(), messages.load(lang, 'pages')]);
  }
  if (path === '/play') return load.play;
  if (path.startsWith('/room/')) return load.room;
  if (path.startsWith('/analyze')) return load.analyze;
  if (path.startsWith('/multi/')) return load.multiRoom;
  if (path.startsWith('/multi')) return load.multi;
  return null;
}

/**
 * Start loading the page at this path. Resolves once it is ready (at once for the
 * home page, which is in the main file) and never rejects: a failed load is retried when the page is opened.
 */
export function preloadPage(path: string, lang: Lang): Promise<void> {
  const loader = loaderFor(path, lang);
  return loader
    ? loader().then(
        () => undefined,
        () => undefined,
      )
    : Promise.resolve();
}

/** Load every page in the background once the browser has nothing else to do. */
export function preloadAllPages(lang: Lang): void {
  const pageTexts = () => messages.load(lang, 'pages');
  const all = () =>
    [...Object.values(learning), ...Object.values(load), pageTexts, engine].forEach(
      (l) => void l().catch(() => undefined),
    );
  if ('requestIdleCallback' in window) window.requestIdleCallback(all, { timeout: 3000 });
  else setTimeout(all, 1200);
}
