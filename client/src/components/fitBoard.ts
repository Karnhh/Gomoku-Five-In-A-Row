// Measure the space available for a game board.

/** How far the action bar's fade (studio.css, .play-actions::before) reaches above the bar. */
const FADE = 28;
/** Between the board and what is below it. */
const GAP = 4;
/** On screens this short, only the first row of a bar that wraps stays on screen; the rest scrolls into view. */
const SHORT = 620;
/**
 * The screens on which .play-side is dissolved into the page (display: contents): upright and narrow ones
 * (page-layout.css), and those of computers (studio/play.css). browser-tests/speed.spec.ts compares this with the styles.
 */
const DISSOLVED =
  '(max-width: 860px) and (orientation: portrait), (max-width: 499.98px), (min-width: 1000px) and (min-height: 650px)';

/**
 * Safari can keep the previous layout after the phone is turned: with container queries it did so
 * often, which is why the site has none. Only taking the page out and back makes it look again.
 */
function refreshStaleLayout(page: HTMLElement) {
  const side = page.querySelector('.play-side');
  if (!side || (getComputedStyle(side).display === 'contents') === matchMedia(DISSOLVED).matches) return;
  const { scrollX, scrollY } = window;
  page.style.display = 'none';
  void page.offsetHeight;
  page.style.display = '';
  window.scrollTo(scrollX, scrollY);
}

/** What the styles are told about the bar of buttons, when it stays at the bottom of the screen. */
const BAR_SIZES = ['--board-below', '--bar-height', '--bar-rest'];

/** The rows of a bar after its first one, which stay out of the way on short screens. */
function heightOfRest(bar: HTMLElement): number {
  const [first, last] = [bar.firstElementChild, bar.lastElementChild];
  if (window.innerHeight > SHORT || !(first instanceof HTMLElement) || !(last instanceof HTMLElement)) return 0;
  return last.offsetTop - first.offsetTop;
}

/** How far the line with the turn reaches below the board, where it stands under it. */
function statusBelow(page: HTMLElement, board: HTMLElement): number {
  const status = page.querySelector('.play-side > .status')?.getBoundingClientRect();
  const { bottom } = board.getBoundingClientRect();
  return status && status.top >= bottom ? status.bottom - bottom : 0;
}

/** Measures the page and hands the sizes to CSS. */
function fit(page: HTMLElement, board: HTMLElement): void {
  refreshStaleLayout(page);
  const tell = (name: string, px: number) => page.style.setProperty(name, `${px}px`);
  tell('--board-top', Math.round(board.getBoundingClientRect().top + window.scrollY));
  const bar = page.querySelector<HTMLElement>('.play-actions');
  if (!bar || getComputedStyle(bar).position !== 'sticky') {
    for (const name of BAR_SIZES) page.style.removeProperty(name);
    return;
  }
  const rest = heightOfRest(bar);
  const height = bar.offsetHeight - rest;
  tell('--bar-rest', rest);
  tell('--bar-height', height);
  // measured last: the lines above can resize the board
  tell('--board-below', Math.ceil(height + Math.max(FADE, statusBelow(page, board)) + GAP));
}

/**
 * Attach this ref to the game page's <main>. CSS uses --board-top and --board-below
 * to leave room for the player cards, turn indicator and sticky action bar, and
 * --bar-height and --bar-rest to place that bar and the questions above it.
 */
export function fitBoard(page: HTMLElement | null): (() => void) | undefined {
  const board = page?.querySelector<HTMLElement>('.play-board');
  if (!page || !board) return;
  let frame = 0;
  const later = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => fit(page, board));
  };
  const watch = new ResizeObserver(later);
  watch.observe(page);
  for (const part of page.querySelectorAll('.play-layout > *, .play-side > *')) watch.observe(part);
  window.addEventListener('resize', later);
  // before the first drawing, or the board would appear small and jump to its size
  fit(page, board);
  return () => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    window.removeEventListener('resize', later);
  };
}
