import { useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, PointerEvent } from 'react';

const optionSelector = ':scope > :is(button:not(:disabled), a[href])';
const selectedSelector = ':scope > :is([aria-pressed="true"], [aria-current="page"])';
const dragThreshold = 10;

function showIndicator(group: HTMLElement, option: HTMLElement | null) {
  const previous = group.querySelector<HTMLElement>(':scope > [data-highlighted]');
  if (previous !== option) previous?.removeAttribute('data-highlighted');
  if (!option?.offsetWidth || !option.offsetHeight) {
    delete group.dataset.indicator;
    return;
  }
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = option;
  group.style.setProperty('--choice-x', `${offsetLeft}px`);
  group.style.setProperty('--choice-y', `${offsetTop}px`);
  group.style.setProperty('--choice-width', `${offsetWidth}px`);
  group.style.setProperty('--choice-height', `${offsetHeight}px`);
  option.dataset.highlighted = '';
  group.dataset.indicator = '';
}

function closestOption(group: HTMLElement, x: number, y: number) {
  const bounds = group.getBoundingClientRect();
  if (y < bounds.top - 12 || y > bounds.bottom + 12) return null;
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

interface Props extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'nav';
}

/** Keep native buttons and links. A horizontal drag previews a choice and commits on release. */
export function SlidingChoices({ as: Tag = 'div', className = '', children, ...props }: Props) {
  const root = useRef<HTMLElement | null>(null);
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
  }, [Tag]);

  function end(event: PointerEvent<HTMLElement>, commit: boolean) {
    const tracking = drag.current;
    if (tracking?.id !== event.pointerId) return;
    drag.current = null;
    if (!tracking.active) return;

    const group = event.currentTarget;
    const option = commit ? closestOption(group, event.clientX, event.clientY) : null;
    if (option && !option.matches('[aria-pressed="true"], [aria-current="page"]')) {
      option.click();
    } else {
      showIndicator(group, group.querySelector(selectedSelector));
    }
    skipClick.current = true;
  }

  return (
    <Tag
      {...props}
      className={`seg sliding-choices ${className}`}
      ref={(element) => {
        root.current = element;
      }}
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
        const group = event.currentTarget;
        const preview =
          closestOption(group, event.clientX, event.clientY) ?? group.querySelector<HTMLElement>(selectedSelector);
        if (!preview?.hasAttribute('data-highlighted')) showIndicator(group, preview);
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
    </Tag>
  );
}
