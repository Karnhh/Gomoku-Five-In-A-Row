import { useCallback, useRef } from 'react';

/** How far the action bar's fade (studio.css, .play-actions::before) reaches above the bar. */
const FADE = 28;

/**
 * Ref for a game page's <main>. On an upright phone the board takes the height left between
 * what sits above it and the button bar pinned to the bottom (studio.css), and those differ by
 * screen: the player cards and the turn line are taller on wider screens and with more
 * players, and Safari pads the bar for the home indicator. So the page measures them and
 * keeps the results on <main> as --board-top (where the board starts on the page) and
 * --board-below (the bar, its fade and the turn line when that sits under the board), and the
 * whole board and the buttons fit on one screen.
 */
export function useBoardFit() {
  const stop = useRef<(() => void) | null>(null);
  return useCallback((page: HTMLElement | null) => {
    stop.current?.();
    stop.current = null;
    const board = page?.querySelector<HTMLElement>('.play-board');
    if (!page || !board) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const b = board.getBoundingClientRect();
        page.style.setProperty('--board-top', `${Math.round(b.top + window.scrollY)}px`);
        const bar = page.querySelector<HTMLElement>('.play-actions');
        if (!bar || getComputedStyle(bar).position !== 'sticky') {
          page.style.removeProperty('--board-below');
          return;
        }
        const status = page.querySelector<HTMLElement>('.play-side > .status')?.getBoundingClientRect();
        const under = status && status.top >= b.bottom ? status.bottom - b.bottom : 0;
        page.style.setProperty('--board-below', `${Math.ceil(bar.offsetHeight + FADE + under + 4)}px`);
      });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(page);
    for (const el of page.querySelectorAll('.play-layout > *, .play-side > *')) watch.observe(el);
    window.addEventListener('resize', measure);
    measure();
    stop.current = () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
}
