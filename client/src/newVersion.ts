// Every version of the site has its own file names, and a new version replaces the old files. A tab
// left open since then cannot load the rest of its own version any more; only reloading helps.
import { useEffect } from 'react';

/** Whether the site's page now belongs to another version than the one whose main script is given. */
export const isOtherVersion = (page: string, mainScript: string) =>
  page.includes('<script') && !page.includes(mainScript);

/** Holds the main script this tab was reloaded away from. */
const RELOADED_FROM = 'gomoku-reloaded-from';

/** Which version the site has now, or null if it cannot be reached or this page has no main script. */
async function versionOnline(): Promise<{ mainScript: string; isOther: boolean } | null> {
  const mainScript = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  if (!mainScript) return null;
  try {
    const reply = await fetch('/', { cache: 'no-store' });
    return reply.ok ? { mainScript, isOther: isOtherVersion(await reply.text(), mainScript) } : null;
  } catch {
    return null;
  }
}

/**
 * Call when a page did not arrive. Reloads if a newer version has replaced this one, and does nothing
 * if the network is the problem: reloading would then lose the menu as well.
 */
export async function reloadIfReplaced(): Promise<void> {
  const online = await versionOnline();
  if (!online?.isOther) return;
  try {
    // Reloading brought back the same version: once more would only do so again, without end.
    if (sessionStorage.getItem(RELOADED_FROM) === online.mainScript) return;
    sessionStorage.setItem(RELOADED_FROM, online.mainScript);
  } catch {
    return; // no way to tell a second reload from the first
  }
  location.reload();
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
export const canReload = async (): Promise<boolean> => (await versionOnline()) !== null && unsaved.size === 0;
