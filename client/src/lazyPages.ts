// Every page but the first one is a file of its own that the browser loads on demand. This module
// can start those loads ahead of time (for the page being opened, on hovering a
// menu item, and for all of them once the browser is idle), so moving between
// pages never waits on the network or shows a loading screen.
import { lazy } from 'react';
import { keepEngine } from './ai-worker/client.ts';
import engineFile from './ai-worker/worker.ts?worker&url';
import type { LESSONS } from './i18n/files.ts';
import type { Lang } from './i18n/languages.ts';
import { messages } from './i18n/messages.ts';

/** The pages that come with texts of their own. */
const learning = {
  theory: () => import('./pages/Theory.tsx'),
  manual: () => import('./pages/Manual.tsx'),
  patterns: () => import('./pages/Patterns.tsx'),
  references: () => import('./pages/References.tsx'),
} satisfies Record<(typeof LESSONS)[number], () => Promise<unknown>>;

/** The other pages. */
const playing = {
  play: () => import('./pages/Play.tsx'),
  room: () => import('./pages/Room.tsx'),
  analyze: () => import('./pages/Analyze.tsx'),
  multi: () => import('./pages/MultiPlay.tsx'),
  multiRoom: () => import('./pages/MultiRoom.tsx'),
};

/** The bot and the move advice. The development server has no single file to keep. */
const engine = async () => (import.meta.env.DEV ? undefined : keepEngine(engineFile));

// The pages as the routes use them (App.tsx).
export const Theory = lazy(learning.theory);
export const Manual = lazy(learning.manual);
export const Patterns = lazy(learning.patterns);
export const References = lazy(learning.references);
export const Play = lazy(playing.play);
export const Room = lazy(playing.room);
export const Analyze = lazy(playing.analyze);
export const MultiPlay = lazy(playing.multi);
export const MultiRoom = lazy(playing.multiRoom);

/** The start of the addresses of the other pages; the first that fits counts. */
const ADDRESSES: readonly (readonly [start: string, load: () => Promise<unknown>])[] = [
  ['/play', playing.play],
  ['/room/', playing.room],
  ['/analyze', playing.analyze],
  ['/multi/', playing.multiRoom],
  ['/multi', playing.multi],
];

/** What loads the page at an address, a learning page with its translation in parallel. */
function loaderFor(path: string, lang: Lang): (() => Promise<unknown>) | undefined {
  const lesson = Object.entries(learning).find(([name]) => path.startsWith(`/${name}`))?.[1];
  if (lesson) return () => Promise.all([lesson(), messages.load(lang, 'pages')]);
  return ADDRESSES.find(([start]) => path.startsWith(start))?.[1];
}

/**
 * Start loading the page at this path. Resolves once it is ready (at once for the
 * home page, which is in the main file) and never rejects: a failed load is retried when the page is opened.
 */
export async function preloadPage(path: string, lang: Lang): Promise<void> {
  await loaderFor(path, lang)?.().catch(() => undefined);
}

/** A browser that is still busy after this long loads them all the same. */
const LATEST_MS = 3000;
/** For browsers that do not say when they are idle. */
const QUIET_AFTER_MS = 1200;

/** Resolves once the browser has nothing else to do. */
const idle = (): Promise<unknown> =>
  new Promise((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(resolve, { timeout: LATEST_MS });
    else setTimeout(resolve, QUIET_AFTER_MS);
  });

/** Starts these loads together. Resolves when all have ended; one that failed is tried again when it is needed. */
const loadAll = (loads: readonly (() => Promise<unknown>)[]): Promise<unknown> =>
  Promise.all(loads.map((load) => load().catch(() => undefined)));

/** What Chrome knows of the connection; other browsers do not tell. */
type Connection = { saveData?: boolean; effectiveType?: string } | undefined;

/** Does the visitor save data, or have a connection on which a load nobody asked for is in the way? */
const isThrifty = (connection: Connection): boolean =>
  connection?.saveData === true || /2g$/.test(connection?.effectiveType ?? '');

/**
 * Load what other pages need in the background, once the browser has nothing else to do: first the pages for playing,
 * then the lessons with their long texts. A thrifty visitor gets a page when they open it, and ahead of time only the
 * engine, which is small and must not go missing in the middle of a game.
 */
export async function preloadAllPages(lang: Lang): Promise<void> {
  const { connection } = navigator as Navigator & { connection?: Connection };
  await idle();
  if (isThrifty(connection)) {
    await loadAll([engine]);
    return;
  }
  await loadAll([...Object.values(playing), engine]);
  await idle();
  await loadAll([...Object.values(learning), () => messages.load(lang, 'pages')]);
}
