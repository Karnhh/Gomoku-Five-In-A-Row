// Reloading for a file that did not arrive. Every version of the site has its own file names, and a new version
// replaces the old files: a tab left open since then cannot load the rest of its own version any more.
import { useEffect } from 'react';
import { SECOND_MS } from '@gomoku/shared/time';
import { LimitedRequest } from './limitedRequest.ts';

/** A site that has not answered by then counts as out of reach. */
const ANSWER_LIMIT_MS = 5 * SECOND_MS;

/** Whether the site answers with its page. A hotel's sign-in text or an error in its place is no answer. */
async function isSiteOnline(): Promise<boolean> {
  const request = new LimitedRequest(ANSWER_LIMIT_MS);
  try {
    const reply = await fetch('/', { cache: 'no-store', signal: request.signal });
    return reply.ok && isPageOfSite(await reply.text());
  } catch {
    return false;
  } finally {
    request.finish();
  }
}

/** The site's page starts a module, in every version. */
export const isPageOfSite = (page: string): boolean => /<script[^>]+type="module"/.test(page);

/** When this tab last reloaded itself for a page that did not arrive. */
const RELOADED_AT = 'gomoku-reloaded-at';
/** A page that is missing again so soon after that is really gone: once more would only do so again, without end. */
const SOON_MS = 60 * SECOND_MS;

/** Whether this tab may reload itself, which it then writes down. */
function mayReload(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < SOON_MS) return false;
    sessionStorage.setItem(RELOADED_AT, String(Date.now()));
    return true;
  } catch {
    return false; // no way to tell a second reload from the first
  }
}

/**
 * Call when a page did not arrive. Reloads if the site can be reached: the network was away for a moment, and some
 * browsers never ask again for a file that failed once, or a newer version has replaced this one. Otherwise it does
 * nothing, for reloading without a network would lose the menu as well. Tells whether it reloads; `isMissed` says
 * whether the visitor still waits for the page once the site has answered.
 */
export async function reloadForPage(isMissed: () => boolean): Promise<boolean> {
  if (!(await canReload()) || !isMissed() || !mayReload()) return false;
  location.reload();
  return true;
}

/** What a reload would lose: a game on this device, a position being analyzed, a seat that could not be saved. */
const unsaved = new Set<object>();

/** For a page that shows something a reload would lose, for as long as `unsavedWork` says so. */
export function useUnsavedWork(unsavedWork: boolean): void {
  useEffect(() => {
    if (!unsavedWork) return;
    const work = {};
    unsaved.add(work);
    return () => void unsaved.delete(work);
  }, [unsavedWork]);
}

/**
 * Whether reloading now would help and cost nothing: the site can be reached, and nothing on the page
 * would be lost. For a language that did not arrive: Chrome and Safari do not ask again for a file that
 * failed once, so a reload is the only way to it.
 */
export const canReload = async (): Promise<boolean> => (await isSiteOnline()) && unsaved.size === 0;
