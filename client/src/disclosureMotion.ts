// Open and close every <details> smoothly where CSS cannot animate to `auto` height (Safari
// before interpolate-size). Elsewhere studio.css animates ::details-content and this does nothing.

const DURATION = 200;
/** Animated by studio.css in WebKit already (a one-row grid inside ::details-content). */
const handledByCss = '.game-settings';
const interactive = 'a, button, input, label, select, textarea';

interface Motion {
  animation: Animation;
  closing: boolean;
}

/** Install once. Keeps the native element, its keyboard use and its toggle events. */
export function animateDisclosures(): void {
  if (typeof CSS === 'undefined' || CSS.supports('interpolate-size', 'allow-keywords')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motions = new WeakMap<HTMLDetailsElement, Motion>();

  const finish = (details: HTMLDetailsElement) => {
    motions.delete(details);
    details.classList.remove('closing');
    details.style.removeProperty('overflow');
    details.style.removeProperty('box-sizing');
  };

  document.addEventListener(
    'click',
    (event) => {
      if (reduce.matches || event.defaultPrevented) return;
      const target = event.target as Element | null;
      const summary = target?.closest?.('summary');
      const details = summary?.parentElement;
      if (!summary || !(details instanceof HTMLDetailsElement)) return;
      if (details.querySelector(':scope > summary') !== summary || details.matches(handledByCss)) return;
      // a control inside the summary keeps its own click
      const control = target?.closest(interactive);
      if (control && control !== summary && summary.contains(control)) return;
      event.preventDefault();

      const running = motions.get(details);
      const from = details.getBoundingClientRect().height;
      running?.animation.cancel();
      const opening = running ? running.closing : !details.open;
      details.style.overflow = 'hidden';
      details.style.boxSizing = 'border-box';

      let to: number;
      if (opening) {
        details.classList.remove('closing');
        details.open = true;
        to = details.getBoundingClientRect().height;
      } else {
        // the closed height: down to the end of the summary, plus the box's own bottom edge
        const box = details.getBoundingClientRect();
        const style = getComputedStyle(details);
        to =
          summary.getBoundingClientRect().bottom -
          box.top +
          parseFloat(style.paddingBottom) +
          parseFloat(style.borderBottomWidth);
        details.classList.add('closing');
      }
      const animation = details.animate([{ height: `${from}px` }, { height: `${to}px` }], {
        duration: DURATION,
        easing: 'ease',
      });
      motions.set(details, { animation, closing: !opening });
      animation.onfinish = () => {
        if (!opening) details.open = false;
        finish(details);
      };
      animation.oncancel = () => {
        if (motions.get(details)?.animation === animation) finish(details);
      };
    },
    true,
  );
}
