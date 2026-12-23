// A quick double tap presses the same spot twice, but the first tap may already have changed what is
// there: "Ready" turns into "Cancel", and a dialog can open with "Leave game" under the finger. The
// second tap was never meant for the new button, so it is ignored.

/** One press: when, where, and the control it landed on with the words the control showed. */
export interface Press {
  time: number;
  x: number;
  y: number;
  /** null away from any control, for example on the board */
  control: unknown;
  label: string;
}

/** The two taps of a double tap are closer together than this. */
const WITHIN_MS = 400;
const WITHIN_PX = 20;

/** Whether `next` is the second half of a double tap and finds something else than `first` pressed. */
export function isStrayTap(first: Press | null, next: Press): boolean {
  if (!first?.control || next.time - first.time > WITHIN_MS) return false;
  if (Math.hypot(next.x - first.x, next.y - first.y) > WITHIN_PX) return false;
  return next.control !== first.control || next.label !== first.label;
}

/** Install once, before the page listens for anything. */
export function ignoreStrayTaps(): void {
  let first: Press | null = null;
  let ignoring = false;

  function pressOf(event: MouseEvent): Press {
    const target = event.target instanceof Element ? event.target : null;
    // A label and the box inside it are one control: a tap on the label also clicks the box.
    const control = target?.closest('label') ?? target?.closest('button, a[href], summary, input, select') ?? null;
    return {
      // Not event.timeStamp: Safari counts it from different moments for a finger and for a mouse.
      time: performance.now(),
      x: event.clientX,
      y: event.clientY,
      control,
      label: control?.textContent ?? '',
    };
  }

  // The board takes a finger's tap before the click, so the press itself has to be stopped too.
  window.addEventListener(
    'pointerdown',
    (event) => {
      ignoring = isStrayTap(first, pressOf(event));
      if (ignoring) event.stopImmediatePropagation();
    },
    { capture: true },
  );
  window.addEventListener(
    'click',
    (event) => {
      if (event.detail === 0) return; // the keyboard, or a click made by the page
      const press = pressOf(event);
      if (ignoring || isStrayTap(first, press)) {
        ignoring = false;
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      first = press;
    },
    { capture: true },
  );
}
