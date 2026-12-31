// A quick double tap presses the same spot twice, but the first tap may already have changed what is
// there: "Ready" turns into "Cancel", and a dialog can open with "Leave game" under the finger. The
// second tap was never meant for the new button, so it is ignored.

/** One press: where, and the control it landed on with the words the control showed. */
export interface Press {
  x: number;
  y: number;
  /** null away from any control, for example on the board */
  control: unknown;
  label: string;
}

/** A tap this soon after the screen changed was not meant for what is there now. */
const WITHIN_MS = 400;
/** A tap this near counts as one on the same spot. */
const WITHIN_PX = 20;

/**
 * Whether `next` is the second half of a double tap and finds something else than `first` pressed.
 * `shownFor` is how long, in ms, the screen has shown what `first` did, and null if it does not yet.
 */
export function isStrayTap(first: Press | null, next: Press, shownFor: number | null): boolean {
  if (!first?.control || (shownFor !== null && shownFor > WITHIN_MS)) return false;
  if (Math.hypot(next.x - first.x, next.y - first.y) > WITHIN_PX) return false;
  return next.control !== first.control || next.label !== first.label;
}

/** The control a press landed on: a label and the box inside it are one, since a tap on the label also clicks the box. */
function pressOf({ target, clientX, clientY }: MouseEvent): Press {
  const element = target instanceof Element ? target : null;
  const control = element?.closest('label') ?? element?.closest('button, a[href], summary, input, select') ?? null;
  return { x: clientX, y: clientY, control, label: control?.textContent ?? '' };
}

/** Install once, before the page listens for anything. */
export function ignoreStrayTaps(): void {
  let first: Press | null = null;
  /** the press that is under way was stopped, so its click must be stopped as well */
  let ignoring = false;
  // Counted from the picture on the screen and not from the first tap: a slow phone needs a while to
  // draw a board, and handles a tap that came meanwhile only after that.
  let shownAt: number | null = null;
  const isStray = (press: Press) => isStrayTap(first, press, shownAt === null ? null : performance.now() - shownAt);

  // The board takes a finger's tap before the click, so the press itself has to be stopped too.
  function onPress(event: PointerEvent) {
    ignoring = isStray(pressOf(event));
    if (ignoring) event.stopImmediatePropagation();
  }

  function onClick(event: MouseEvent) {
    if (event.detail === 0) return; // the keyboard, or a click made by the page
    const press = pressOf(event);
    if (ignoring || isStray(press)) {
      ignoring = false;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    first = press;
    shownAt = null;
    // the first frame draws what the press did, and the second begins once that is on the screen
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (first === press) shownAt = performance.now();
      }),
    );
  }

  window.addEventListener('pointerdown', onPress, { capture: true });
  window.addEventListener('click', onClick, { capture: true });
}
