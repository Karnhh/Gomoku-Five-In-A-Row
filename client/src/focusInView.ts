// Safari leaves some controls that Tab reaches out of view: it scrolls to the wrong place for an <svg>,
// and does not hold the place while the sections of a long page (content-visibility in learn.css) get
// their real height.

/** How far to scroll, in px, until a box is between the menu and the bottom of the screen; its top comes first. */
export function wayIntoView(box: { top: number; bottom: number }, menu: number, screen: number): number {
  if (box.top < menu) return box.top - menu;
  return Math.max(0, Math.min(box.bottom - screen, box.top - menu));
}

/** Install once. Nothing moves when the browser has already brought the control into view. */
export function keepFocusInView(): void {
  const look = () => {
    const control = document.activeElement;
    if (!control?.closest('.route') || control.closest('dialog')) return;
    // the same room for the menu that the browser itself is told about in foundation.css
    const menu = parseFloat(getComputedStyle(control).scrollMarginTop) || 0;
    const way = wayIntoView(control.getBoundingClientRect(), menu, window.innerHeight);
    if (Math.abs(way) >= 1) window.scrollBy({ top: way, behavior: 'instant' });
  };
  window.addEventListener('keydown', (event) => {
    // The focus moves after this event, and the sections near it are laid out in the next frame.
    if (event.key === 'Tab') requestAnimationFrame(() => requestAnimationFrame(look));
  });
}
