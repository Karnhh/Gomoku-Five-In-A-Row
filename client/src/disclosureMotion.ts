// Open and close every <details> smoothly where CSS cannot animate to `auto` height (Safari
// before interpolate-size). Elsewhere studio.css animates ::details-content and this does nothing.
import { reducedMotion } from './reducedMotion.ts';

const DURATION_MS = 200;
/** Animated by studio.css in WebKit already (a one-row grid inside ::details-content). */
const HANDLED_BY_CSS = '.game-settings';
/** What takes a click for itself. */
const CONTROLS = 'a, button, input, label, select, textarea';

/** One <details> on its way. */
interface Motion {
  animation: Animation;
  isClosing: boolean;
}

/** The <details> whose summary was pressed, unless a control inside the summary takes the click itself. */
function pressedDetails(target: EventTarget | null): { details: HTMLDetailsElement; summary: HTMLElement } | null {
  if (!(target instanceof Element)) return null;
  const summary = target.closest('summary');
  const details = summary?.parentElement;
  if (!summary || !(details instanceof HTMLDetailsElement) || details.matches(HANDLED_BY_CSS)) return null;
  if (details.querySelector(':scope > summary') !== summary) return null;
  const control = target.closest(CONTROLS);
  return control && control !== summary && summary.contains(control) ? null : { details, summary };
}

/** The height on the screen, also halfway. */
const heightOf = (element: HTMLElement): number => element.getBoundingClientRect().height;

/** Down to the end of the summary, plus the box's own bottom edge. */
function closedHeight(details: HTMLDetailsElement, summary: HTMLElement): number {
  const { paddingBottom, borderBottomWidth } = getComputedStyle(details);
  const edge = parseFloat(paddingBottom) + parseFloat(borderBottomWidth);
  return summary.getBoundingClientRect().bottom - details.getBoundingClientRect().top + edge;
}

/** Opens and closes them, and remembers which are on their way. */
class DisclosureMotions {
  private readonly running = new WeakMap<HTMLDetailsElement, Motion>();

  /** Takes over a click on a summary. */
  readonly onClick = (event: MouseEvent): void => {
    if (reducedMotion.matches || event.defaultPrevented) return;
    const pressed = pressedDetails(event.target);
    if (!pressed) return;
    event.preventDefault();
    this.toggle(pressed.details, pressed.summary);
  };

  /** Opens or closes, also halfway through the other. */
  private toggle(details: HTMLDetailsElement, summary: HTMLElement): void {
    const running = this.running.get(details);
    const from = heightOf(details);
    running?.animation.cancel();
    const isOpening = running ? running.isClosing : !details.open;
    details.style.overflow = 'hidden';
    details.style.boxSizing = 'border-box';
    if (isOpening) {
      details.classList.remove('closing');
      details.open = true;
    }
    const to = isOpening ? heightOf(details) : closedHeight(details, summary);
    if (!isOpening) details.classList.add('closing');

    const animation = details.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration: DURATION_MS,
      easing: 'ease',
    });
    this.running.set(details, { animation, isClosing: !isOpening });
    animation.onfinish = () => {
      if (!isOpening) details.open = false;
      this.finish(details);
    };
    animation.oncancel = () => {
      if (this.running.get(details)?.animation === animation) this.finish(details);
    };
  }

  /** The styles of the motion go away, and those of the page count again. */
  private finish(details: HTMLDetailsElement): void {
    this.running.delete(details);
    details.classList.remove('closing');
    details.style.removeProperty('overflow');
    details.style.removeProperty('box-sizing');
  }
}

/** Install once. Keeps the native element, its keyboard use and its toggle events. */
export function animateDisclosures(): void {
  if (typeof CSS === 'undefined' || CSS.supports('interpolate-size', 'allow-keywords')) return;
  document.addEventListener('click', new DisclosureMotions().onClick, true);
}
