/** In px. A window this narrow is small if it is low as well, or lower than wide. */
const NARROW = 500;
const LOW = 420;

/**
 * Marks <html> with .small-window while the page is in one of the smallest windows of an iPad
 * (about 370 × 330 px), where studio.css lets nothing stay in place over the board.
 *
 * A media query cannot do this: Safari's bars fold away on scrolling, which makes the page half
 * as tall again, so the rule would end, and the board change size, under the reader's finger.
 * 100svh is the height with the bars open and does not change on scrolling.
 */
export function watchSmallWindow(): void {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;inset:0 0 auto;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const check = () => {
    const [width, height] = [window.innerWidth, probe.offsetHeight || window.innerHeight];
    const isSmall = width < NARROW && (height <= LOW || height < width);
    document.documentElement.classList.toggle('small-window', isSmall);
  };
  new ResizeObserver(check).observe(probe);
  check();
}
