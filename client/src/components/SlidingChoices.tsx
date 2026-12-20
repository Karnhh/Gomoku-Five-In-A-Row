import { useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, PointerEvent } from 'react';

const optionSelector = ':scope > :is(button:not(:disabled), a[href])';
const selectedSelector = ':scope > :is([aria-pressed="true"], [aria-current="page"])';
const dragThreshold = 10;

function showIndicator(group: HTMLDivElement, option: HTMLElement | null) {
  if (!option?.offsetWidth || !option.offsetHeight) {
    delete group.dataset.indicator;
    return;
  }
  group.style.setProperty('--choice-x', `${option.offsetLeft}px`);
  group.style.setProperty('--choice-y', `${option.offsetTop}px`);
  group.style.setProperty('--choice-width', `${option.offsetWidth}px`);
  group.style.setProperty('--choice-height', `${option.offsetHeight}px`);
  group.dataset.indicator = '';
}

function closestOption(group: HTMLDivElement, x: number, y: number) {
  let best: HTMLElement | null = null;
  let shortest = Infinity;
  for (const option of group.querySelectorAll<HTMLElement>(optionSelector)) {
    const box = option.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const dx = Math.max(box.left - x, x - box.right, 0);
    const dy = Math.max(box.top - y, y - box.bottom, 0);
    const distance = Math.hypot(dx, dy);
    if (distance < shortest) {
      shortest = distance;
      best = option;
    }
  }
  return best;
}

/** Keep native buttons and links. A horizontal drag previews a choice and commits on release. */
export function SlidingChoices({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; active: boolean } | null>(null);
  const skipClick = useRef(false);

  useLayoutEffect(() => {
    const group = root.current!;
    const sync = () => {
      if (!drag.current?.active) showIndicator(group, group.querySelector(selectedSelector));
    };
    const resize = new ResizeObserver(sync);
    function observeOptions() {
      resize.disconnect();
      resize.observe(group);
      for (const option of group.querySelectorAll(optionSelector)) resize.observe(option);
    }
    observeOptions();
    const mutation = new MutationObserver((records) => {
      if (records.some((record) => record.type === 'childList')) observeOptions();
      sync();
    });
    mutation.observe(group, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-pressed', 'aria-current', 'disabled'],
    });
    sync();
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, []);

  function end(event: PointerEvent<HTMLDivElement>, commit: boolean) {
    const tracking = drag.current;
    if (tracking?.id !== event.pointerId) return;
    drag.current = null;
    if (!tracking.active) return;

    const group = event.currentTarget;
    const bounds = group.getBoundingClientRect();
    const inRow = event.clientY >= bounds.top - 12 && event.clientY <= bounds.bottom + 12;
    const option = commit && inRow ? closestOption(group, event.clientX, event.clientY) : null;
    if (option && !option.matches('[aria-pressed="true"], [aria-current="page"]')) {
      option.click();
    } else {
      showIndicator(group, group.querySelector(selectedSelector));
    }
    skipClick.current = true;
  }

  return (
    <div
      {...props}
      className={`seg sliding-choices ${className}`}
      ref={root}
      onDragStart={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        skipClick.current = false;
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
      }}
      onPointerMove={(event) => {
        const tracking = drag.current;
        if (tracking?.id !== event.pointerId) return;
        const dx = Math.abs(event.clientX - tracking.x);
        const dy = Math.abs(event.clientY - tracking.y);
        if (!tracking.active) {
          if (dy >= dragThreshold && dy > dx) {
            drag.current = null;
            return;
          }
          if (dx < dragThreshold || dx <= dy) return;
          tracking.active = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        showIndicator(event.currentTarget, closestOption(event.currentTarget, event.clientX, event.clientY));
      }}
      onPointerUp={(event) => end(event, true)}
      onPointerCancel={(event) => end(event, false)}
      onLostPointerCapture={(event) => {
        // Touch starts captured by the option itself. The drag transfers capture to the group.
        if (event.target === event.currentTarget) end(event, false);
      }}
      onPointerLeave={() => {
        if (!drag.current?.active) drag.current = null;
      }}
      onClickCapture={(event) => {
        if (!skipClick.current || event.detail === 0) return;
        skipClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {children}
    </div>
  );
}
