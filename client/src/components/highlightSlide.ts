// The highlight of a row of choices: it lies on the chosen one, and a press picks it up and slides it to another.

const OPTIONS = ':scope > :is(button:not(:disabled), a[href])';
const SELECTED = ':is([aria-pressed="true"], [aria-current="page"])';
/** How far a pointer moves sideways before it is a slide and not a tap. */
const SLIDE_AFTER_PX: Readonly<Record<string, number>> = { touch: 8, pen: 6, mouse: 4 };
/** A press held this long picks the highlight up even before the pointer moves. */
const HOLD_MS = 180;
/** While picking up, the highlight glides to the pointer; after that it follows with no delay. */
const PICK_UP_MS = 100;
/** Letting go this far above or below the group leaves the choice as it was. */
const RELEASE_MARGIN_PX = 32;
/** Options whose tops differ by less are in one row. */
const SAME_ROW_PX = 4;
/** Past the middle between two options the second one is nearer. */
const HALFWAY = 0.5;

/** What is asked of a pointer event. */
type Pointer = Pick<PointerEvent, 'pointerId' | 'pointerType' | 'clientX' | 'clientY'>;

/** A place inside the group, in px. */
interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** An option and its place. */
interface Slot extends Box {
  element: HTMLElement;
  center: number;
}
/** The options that stand side by side. */
interface Row {
  middle: number;
  /** from left to right */
  slots: Slot[];
}

/** Where an option is, whatever is transformed or scrolled. */
const boxOf = ({ offsetLeft, offsetTop, offsetWidth, offsetHeight }: HTMLElement): Box => ({
  x: offsetLeft,
  y: offsetTop,
  width: offsetWidth,
  height: offsetHeight,
});

/** The options' boxes, measured once when a slide starts and grouped into rows (wrapped choices). */
function measure(group: HTMLElement): Row[] {
  const rows: Row[] = [];
  for (const element of group.querySelectorAll<HTMLElement>(OPTIONS)) {
    const box = boxOf(element);
    if (!box.width || !box.height) continue;
    const slot = { ...box, element, center: box.x + box.width / 2 };
    const row = rows.find(({ slots }) => Math.abs(slots[0].y - box.y) < SAME_ROW_PX);
    if (row) row.slots.push(slot);
    else rows.push({ middle: box.y + box.height / 2, slots: [slot] });
  }
  for (const { slots } of rows) slots.sort((a, b) => a.x - b.x);
  return rows;
}

/** The value that lies so far (0..1) on the way from one to the other. */
const between = (from: number, to: number, part: number): number => from + (to - from) * part;

/**
 * Where the highlight sits for a pointer at (x, y) inside the group: on the nearest row,
 * between the two options around the pointer, sliding and stretching from one to the next.
 */
function follow(rows: readonly Row[], x: number, y: number): { box: Box; nearest: HTMLElement } {
  const { slots } = rows.reduce((best, row) => (Math.abs(y - row.middle) < Math.abs(y - best.middle) ? row : best));
  const after = slots.findIndex(({ center }) => x < center);
  if (after === 0) return { box: slots[0], nearest: slots[0].element };
  if (after < 0) {
    const last = slots[slots.length - 1];
    return { box: last, nearest: last.element };
  }
  const [a, b] = [slots[after - 1], slots[after]];
  const part = (x - a.center) / (b.center - a.center);
  const box = {
    x: between(a.x, b.x, part),
    y: between(a.y, b.y, part),
    width: between(a.width, b.width, part),
    height: between(a.height, b.height, part),
  };
  return { box, nearest: part < HALFWAY ? a.element : b.element };
}

/** The pointer that presses the group, until it is clear whether it taps, scrolls the page or slides. */
class Press {
  readonly id: number;
  readonly startX: number;
  readonly startY: number;
  readonly threshold: number;
  /** where the pointer is now */
  x: number;
  y: number;
  /** the timer that picks the highlight up, or 0 */
  hold = 0;
  slide: Slide | null = null;

  constructor(event: Pointer) {
    this.id = event.pointerId;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.x = event.clientX;
    this.y = event.clientY;
    this.threshold = SLIDE_AFTER_PX[event.pointerType] ?? SLIDE_AFTER_PX.touch;
  }

  /** Which way it has gone, once it has gone far enough. */
  direction(): 'across' | 'along' | null {
    const along = Math.abs(this.x - this.startX);
    const across = Math.abs(this.y - this.startY);
    if (across >= this.threshold && across > along) return 'across';
    return along >= this.threshold && along > across ? 'along' : null;
  }

  /** Nothing more will come of this press. */
  drop(): void {
    clearTimeout(this.hold);
    if (this.slide) cancelAnimationFrame(this.slide.frame);
  }
}

/** The highlight in the hand of the pointer. */
interface Slide {
  rows: Row[];
  /** the group's corner on screen when the slide started */
  left: number;
  top: number;
  bottom: number;
  startedAt: number;
  /** the next drawing, or 0 */
  frame: number;
}

/** The highlight of one group. The component hands it every event of the pointer. */
export class HighlightSlide {
  private readonly group: HTMLElement;
  private currentPress: Press | null = null;
  /** the click that a slide ends with is no choice of its own */
  private skipsClick = false;

  constructor(group: HTMLElement) {
    this.group = group;
  }

  /** Does the highlight follow a pointer? */
  get isSliding(): boolean {
    return Boolean(this.currentPress?.slide);
  }

  /** Keeps the highlight on the chosen option, whatever changes. Returns a function that ends it. */
  watch(): () => void {
    const settle = () => {
      if (!this.isSliding) this.settle();
    };
    const resize = new ResizeObserver(settle);
    const observeOptions = () => {
      resize.disconnect();
      resize.observe(this.group);
      for (const option of this.group.querySelectorAll(OPTIONS)) resize.observe(option);
    };
    const mutation = new MutationObserver((records) => {
      if (records.some(({ type }) => type === 'childList')) observeOptions();
      settle();
    });
    observeOptions();
    mutation.observe(this.group, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-pressed', 'aria-current', 'disabled'],
    });
    // A language read the other way swaps the sides without changing any size.
    mutation.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    settle();
    return () => {
      resize.disconnect();
      mutation.disconnect();
      this.currentPress?.drop();
    };
  }

  /** A pointer goes down on the group. */
  press(event: Pointer): void {
    this.skipsClick = false;
    this.currentPress?.drop();
    const press = new Press(event);
    this.currentPress = press;
    // a mouse slides as soon as it moves; a finger or pen can also press and hold
    if (event.pointerType !== 'mouse') {
      press.hold = window.setTimeout(() => {
        if (this.currentPress === press) this.pickUp(press);
      }, HOLD_MS);
    }
  }

  /** The pointer moves: a slide begins or goes on, or the page scrolls. */
  move(event: Pointer): void {
    const press = this.pressOf(event);
    if (!press) return;
    press.x = event.clientX;
    press.y = event.clientY;
    if (press.slide) {
      press.slide.frame ||= requestAnimationFrame(() => this.draw(press));
      return;
    }
    const direction = press.direction();
    if (direction === 'along') this.pickUp(press);
    // the page is scrolling
    else if (direction === 'across') this.forget(press);
  }

  /** The pointer lets go, and chooses the option nearest to it. */
  release(event: Pointer): void {
    this.end(event, true);
  }

  /** The browser takes the pointer away, and the choice stays. */
  cancel(event: Pointer): void {
    this.end(event, false);
  }

  /** The pointer leaves the group before it has started to slide. */
  leave(): void {
    if (this.currentPress && !this.currentPress.slide) this.forget(this.currentPress);
  }

  /** Whether this click only ends a slide. Clicks of the keyboard never do. */
  skips(click: Pick<MouseEvent, 'detail'>): boolean {
    if (!this.skipsClick || click.detail === 0) return false;
    this.skipsClick = false;
    return true;
  }

  /** The press this event belongs to: other fingers do not count. */
  private pressOf(event: Pointer): Press | null {
    return this.currentPress?.id === event.pointerId ? this.currentPress : null;
  }

  /** Ends a press without a choice. */
  private forget(press: Press): void {
    press.drop();
    this.currentPress = null;
  }

  /** The highlight goes into the hand of the pointer. */
  private pickUp(press: Press): void {
    clearTimeout(press.hold);
    const rows = measure(this.group);
    if (press.slide || !rows.length) return;
    try {
      this.group.setPointerCapture(press.id);
    } catch {
      // The pointer is already gone.
      this.currentPress = null;
      return;
    }
    const box = this.group.getBoundingClientRect();
    press.slide = {
      rows,
      left: box.left + this.group.clientLeft,
      top: box.top + this.group.clientTop,
      bottom: box.bottom,
      startedAt: performance.now(),
      frame: 0,
    };
    this.group.dataset.dragging = 'pick-up';
    this.draw(press);
  }

  /** Moves the highlight to the latest pointer position, once per frame at most. */
  private draw({ slide, x, y }: Press): void {
    if (!slide) return;
    slide.frame = 0;
    const { dragging } = this.group.dataset;
    if (dragging === 'pick-up' && performance.now() - slide.startedAt > PICK_UP_MS) this.group.dataset.dragging = '';
    const { box, nearest } = follow(slide.rows, x - slide.left, y - slide.top);
    this.place(box);
    this.mark(nearest);
  }

  /** The pointer is gone: the highlight settles on the nearest option if that is chosen, else where it was. */
  private end(event: Pointer, commits: boolean): void {
    const press = this.pressOf(event);
    if (!press) return;
    this.forget(press);
    const { slide } = press;
    if (!slide) return;
    delete this.group.dataset.dragging;
    const { clientX: x, clientY: y } = event;
    const isInside = y > slide.top - RELEASE_MARGIN_PX && y < slide.bottom + RELEASE_MARGIN_PX;
    const option = commits && isInside ? follow(slide.rows, x - slide.left, y - slide.top).nearest : null;
    if (option && !option.matches(SELECTED)) {
      // settle on the new choice now; the re-render that marks it selected keeps it there
      this.show(option);
      option.click();
    } else {
      this.settle();
    }
    this.skipsClick = true;
  }

  /** Puts the highlight on the chosen option. */
  private settle(): void {
    this.show(this.group.querySelector<HTMLElement>(`:scope > ${SELECTED}`));
  }

  /** Puts the highlight on an option, or takes it away if there is none to be seen. */
  private show(option: HTMLElement | null): void {
    this.mark(option);
    if (!option?.offsetWidth || !option.offsetHeight) {
      delete this.group.dataset.indicator;
      return;
    }
    this.place(boxOf(option));
    this.group.dataset.indicator = '';
  }

  /** The option under the highlight has other colors. */
  private mark(option: HTMLElement | null): void {
    const previous = this.group.querySelector<HTMLElement>(':scope > [data-highlighted]');
    if (previous === option) return;
    previous?.removeAttribute('data-highlighted');
    if (option) option.dataset.highlighted = '';
  }

  /** Tells the styles where the highlight is. */
  private place(box: Box): void {
    for (const side of ['x', 'y', 'width', 'height'] as const) {
      this.group.style.setProperty(`--choice-${side}`, `${box[side]}px`);
    }
  }
}
