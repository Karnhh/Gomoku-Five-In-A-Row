// Every version of the site has its own file names, and a new version replaces the old files. A tab
// left open since then cannot load the rest of its own version any more; only reloading helps.

/** Whether the site's page now belongs to another version than the one whose main script is given. */
export const isOtherVersion = (page: string, mainScript: string) =>
  page.includes('<script') && !page.includes(mainScript);

/** Holds the main script this tab was reloaded away from. */
const RELOADED_FROM = 'gomoku-reloaded-from';

/**
 * Call when a file of the site did not arrive. Reloads if a newer version has replaced this one, and
 * does nothing if the network is the problem: reloading would then lose the page as well.
 * `before` runs only when it does reload.
 */
export async function reloadIfReplaced(before?: () => void): Promise<void> {
  const mainScript = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  if (!mainScript) return;
  try {
    const reply = await fetch('/', { cache: 'no-store' });
    if (!reply.ok || !isOtherVersion(await reply.text(), mainScript)) return;
    // Reloading brought back the same version: once more would only do so again, without end.
    if (sessionStorage.getItem(RELOADED_FROM) === mainScript) return;
    sessionStorage.setItem(RELOADED_FROM, mainScript);
    before?.();
    location.reload();
  } catch {
    // no network, or no way to tell a second reload from the first
  }
}
