// Measure the space available for a game board on portrait screens.
import { useCallback, useRef } from 'react';

/** How far the action bar's fade (studio.css, .play-actions::before) reaches above the bar. */
const FADE = 28;
/** On screens this short, only the first row of a bar that wraps stays on screen; the rest scrolls into view. */
const SHORT = 620;
/** The screens on which studio.css stacks the page: there .play-side is display: contents. */
const UPRIGHT = '(max-width: 860px) and (orientation: portrait), (max-width: 499.98px)';

/**
 * Safari can keep the previous layout after the phone is turned: with container queries it did so
 * often, which is why the site has none. Only taking the page out and back makes it look again.
 */
function refreshStaleLayout(page: HTMLElement) {
  const side = page.querySelector('.play-side');
  if (!side || (getComputedStyle(side).display === 'contents') === matchMedia(UPRIGHT).matches) return;
  const { scrollX, scrollY } = window;
  page.style.display = 'none';
  void page.offsetHeight;
  page.style.display = '';
  window.scrollTo(scrollX, scrollY);
}

/**
 * Attach this ref to the game page's <main>. CSS uses --board-top and --board-below
 * to leave room for the player cards, turn indicator and sticky action bar, and
 * --bar-height and --bar-rest to place that bar and the questions above it.
 */
export function useBoardFit() {
  const stop = useRef<(() => void) | null>(null);
  return useCallback((page: HTMLElement | null) => {
    stop.current?.();
    stop.current = null;
    const board = page?.querySelector<HTMLElement>('.play-board');
    if (!page || !board) return;
    let frame = 0;
    const fit = () => {
      refreshStaleLayout(page);
      const top = board.getBoundingClientRect().top + window.scrollY;
      page.style.setProperty('--board-top', `${Math.round(top)}px`);
      const bar = page.querySelector<HTMLElement>('.play-actions');
      if (!bar || getComputedStyle(bar).position !== 'sticky') {
        for (const name of ['--board-below', '--bar-height', '--bar-rest']) page.style.removeProperty(name);
        return;
      }
      const [first, last] = [bar.firstElementChild, bar.lastElementChild] as (HTMLElement | null)[];
      const rest = first && last && window.innerHeight <= SHORT ? last.offsetTop - first.offsetTop : 0;
      const height = bar.offsetHeight - rest;
      page.style.setProperty('--bar-rest', `${rest}px`);
      page.style.setProperty('--bar-height', `${height}px`);
      const status = page.querySelector<HTMLElement>('.play-side > .status')?.getBoundingClientRect();
      const { bottom } = board.getBoundingClientRect(); // read again: the lines above can resize the board
      const under = status && status.top >= bottom ? status.bottom - bottom : 0;
      page.style.setProperty('--board-below', `${Math.ceil(height + Math.max(FADE, under) + 4)}px`);
    };
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const watch = new ResizeObserver(measure);
    watch.observe(page);
    for (const el of page.querySelectorAll('.play-layout > *, .play-side > *')) watch.observe(el);
    window.addEventListener('resize', measure);
    fit(); // before the first drawing, or the board would appear small and jump to its size
    stop.current = () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
}
