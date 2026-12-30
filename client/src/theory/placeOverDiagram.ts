// Puts the ring on the current box of the diagram and the bubble next to the box it talks about.
// One transform each per change, animated by the GPU; nothing runs per frame here.
import { within } from '../within.ts';

/**
 * The ring is drawn this wide and scaled to sit a little outside the icon it marks,
 * inside the box's own padding, so it never covers the box's text.
 */
const RING_PX = 46;
const RING_MARGIN_PX = 4;
/** Between the bubble and its box, and the least room to the edges of the diagram. */
const BUBBLE_GAP_PX = 12;
const EDGE_PX = 8;
/** The tip of the bubble keeps away from its round corners. */
const TIP_MARGIN_PX = 16;

/** Finds the places for the ring and the bubble in one drawing of the diagram. */
export class DiagramOverlay {
  private readonly figure: HTMLElement;

  constructor(figure: HTMLElement) {
    this.figure = figure;
  }

  /** Where an element is, measured from inside the diagram's border, where absolute children start. */
  private boxOf(element: Element): DOMRect {
    const figure = this.figure.getBoundingClientRect();
    const { left, top, width, height } = element.getBoundingClientRect();
    const [x, y] = [figure.left + this.figure.clientLeft, figure.top + this.figure.clientTop];
    return new DOMRect(left - x, top - y, width, height);
  }

  /** Around the icon of the current box. */
  placeRing(ring: HTMLElement, icon: HTMLElement): void {
    const { x, y, width, height } = this.boxOf(icon);
    ring.dataset.round = icon.closest('.link, .loop') ? '1' : '';
    const scale = (width + 2 * RING_MARGIN_PX) / RING_PX;
    ring.style.transform = `translate3d(${x + width / 2}px, ${y + height / 2}px, 0) scale(${scale})`;
  }

  /** Below the box if there is room, else above it. */
  placeBubble(bubble: HTMLElement, box: Element): void {
    const { x, top, bottom, width } = this.boxOf(box);
    const { offsetWidth, offsetHeight } = bubble;
    const center = x + width / 2;
    const left = within(center - offsetWidth / 2, EDGE_PX, this.figure.clientWidth - offsetWidth - EDGE_PX);
    const below = bottom + BUBBLE_GAP_PX;
    const fits = below + offsetHeight <= this.figure.clientHeight;
    bubble.dataset.side = fits ? 'below' : 'above';
    const tip = within(center - left, TIP_MARGIN_PX, offsetWidth - TIP_MARGIN_PX);
    bubble.style.setProperty('--tip', `${tip}px`);
    bubble.style.transform = `translate3d(${left}px, ${fits ? below : top - offsetHeight - BUBBLE_GAP_PX}px, 0)`;
  }
}

/** Runs `place` so that an element that was not to be seen appears there without flying in from the corner. */
export function placeAtOnce(elements: readonly HTMLElement[], place: () => void): void {
  const fresh = elements.filter((element) => !element.dataset.placed);
  for (const element of fresh) element.style.transition = 'none';
  place();
  for (const element of fresh) {
    void element.offsetWidth;
    element.style.transition = '';
    element.dataset.placed = '1';
  }
}
