import { useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, PointerEvent } from 'react';

const optionSelector = ':scope > :is(button:not(:disabled), a[href])';
const selectedSelector = ':scope > :is([aria-pressed="true"], [aria-current="page"])';
/** How far a pointer moves sideways before it is a slide and not a tap. */
const slideAfter = { touch: 8, pen: 6, mouse: 4 } as Record<string, number>;
/** A press held this long picks the highlight up even before the pointer moves. */
const holdMs = 180;
/** While picking up, the highlight glides to the pointer; after that it follows with no delay. */
const pickUpMs = 100;
/** Letting go this far above or below the group leaves the choice as it was. */
const releaseMargin = 32;

function showIndicator(group: HTMLElement, option: HTMLElement | null) {
  markHighlighted(group, option);
  if (!option?.offsetWidth || !option.offsetHeight) {
    delete group.dataset.indicator;
    return;
  }
  place(group, option.offsetLeft, option.offsetTop, option.offsetWidth, option.offsetHeight);
  group.dataset.indicator = '';
}

function markHighlighted(group: HTMLElement, option: HTMLElement | null) {
  const previous = group.querySelector<HTMLElement>(':scope > [data-highlighted]');
  if (previous === option) return;
  previous?.removeAttribute('data-highlighted');
  if (option) option.dataset.highlighted = '';
}

function place(group: HTMLElement, x: number, y: number, width: number, height: number) {
  group.style.setProperty('--choice-x', `${x}px`);
  group.style.setProperty('--choice-y', `${y}px`);
  group.style.setProperty('--choice-width', `${width}px`);
  group.style.setProperty('--choice-height', `${height}px`);
}

interface Slot {
  el: HTMLElement;
  x: number;
  y: number;
  width: number;
  height: number;
  center: number;
}
interface Row {
  middle: number;
  slots: Slot[];
}

/** The options' boxes, measured once when a slide starts and grouped into rows (wrapped choices). */
function measure(group: HTMLElement): Row[] {
  const rows: Row[] = [];
  for (const el of group.querySelectorAll<HTMLElement>(optionSelector)) {
    const { offsetLeft: x, offsetTop: y, offsetWidth: width, offsetHeight: height } = el;
    if (!width || !height) continue;
    const slot = { el, x, y, width, height, center: x + width / 2 };
    const row = rows.find((r) => Math.abs(r.slots[0].y - y) < 4);
    if (row) row.slots.push(slot);
    else rows.push({ middle: y + height / 2, slots: [slot] });
  }
  for (const row of rows) row.slots.sort((a, b) => a.x - b.x);
  return rows;
}

/**
 * Where the highlight sits for a pointer at (px, py) inside the group: on the nearest row,
 * between the two options around the pointer, sliding and stretching from one to the next.
 */
function follow(rows: Row[], px: number, py: number) {
  let row = rows[0];
  for (const r of rows) if (Math.abs(py - r.middle) < Math.abs(py - row.middle)) row = r;
  const slots = row.slots;
  const first = slots[0];
  const last = slots[slots.length - 1];
  if (px <= first.center) return { ...first, nearest: first.el };
  if (px >= last.center) return { ...last, nearest: last.el };
  let i = 0;
  while (px >= slots[i + 1].center) i++;
  const a = slots[i];
  const b = slots[i + 1];
  const t = (px - a.center) / (b.center - a.center);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    width: a.width + (b.width - a.width) * t,
    height: a.height + (b.height - a.height) * t,
    nearest: t < 0.5 ? a.el : b.el,
  };
}

interface Drag {
  id: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  threshold: number;
  active: boolean;
  hold: number;
  frame: number;
  rows: Row[];
  /** the group's corner on screen when the slide started */
  left: number;
  top: number;
  bottom: number;
  pickedUpAt: number;
  nearest: HTMLElement | null;
}

interface Props extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'nav';
}

/**
 * Keep native buttons and links. Press and hold, or slide sideways, to pick up the highlight:
 * it then follows the finger, pen or mouse with no delay and settles on the nearest choice,
 * which is chosen when the pointer lets go.
 */
export function SlidingChoices({ as: Tag = 'div', className = '', children, ...props }: Props) {
  const root = useRef<HTMLElement | null>(null);
  const drag = useRef<Drag | null>(null);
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
    // A language read the other way swaps the sides without changing any size.
    mutation.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    sync();
    return () => {
      resize.disconnect();
      mutation.disconnect();
      const tracking = drag.current;
      if (tracking) {
        clearTimeout(tracking.hold);
        cancelAnimationFrame(tracking.frame);
      }
    };
  }, [Tag]);

  /** Move the highlight to the latest pointer position, once per frame at most. */
  function render() {
    const tracking = drag.current;
    const group = root.current;
    if (!tracking?.active || !group) return;
    tracking.frame = 0;
    if (group.dataset.dragging === 'pick-up' && performance.now() - tracking.pickedUpAt > pickUpMs)
      group.dataset.dragging = '';
    const spot = follow(tracking.rows, tracking.x - tracking.left, tracking.y - tracking.top);
    place(group, spot.x, spot.y, spot.width, spot.height);
    if (spot.nearest !== tracking.nearest) {
      tracking.nearest = spot.nearest;
      markHighlighted(group, spot.nearest);
    }
  }

  function schedule() {
    const tracking = drag.current;
    if (tracking && !tracking.frame) tracking.frame = requestAnimationFrame(render);
  }

  function pickUp(group: HTMLElement) {
    const tracking = drag.current;
    if (!tracking || tracking.active) return;
    clearTimeout(tracking.hold);
    const rows = measure(group);
    if (!rows.length) return;
    try {
      group.setPointerCapture(tracking.id);
    } catch {
      // The pointer is already gone.
      drag.current = null;
      return;
    }
    const box = group.getBoundingClientRect();
    tracking.active = true;
    tracking.rows = rows;
    tracking.left = box.left + group.clientLeft;
    tracking.top = box.top + group.clientTop;
    tracking.bottom = box.bottom;
    tracking.pickedUpAt = performance.now();
    group.dataset.dragging = 'pick-up';
    render();
  }

  function end(event: PointerEvent<HTMLElement>, commit: boolean) {
    const tracking = drag.current;
    if (tracking?.id !== event.pointerId) return;
    drag.current = null;
    clearTimeout(tracking.hold);
    cancelAnimationFrame(tracking.frame);
    if (!tracking.active) return;

    const group = event.currentTarget;
    delete group.dataset.dragging;
    const inside = event.clientY > tracking.top - releaseMargin && event.clientY < tracking.bottom + releaseMargin;
    const option =
      commit && inside
        ? follow(tracking.rows, event.clientX - tracking.left, event.clientY - tracking.top).nearest
        : null;
    if (option && !option.matches('[aria-pressed="true"], [aria-current="page"]')) {
      // settle on the new choice now; the re-render that marks it selected keeps it there
      showIndicator(group, option);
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
        const previous = drag.current;
        if (previous) clearTimeout(previous.hold);
        const group = event.currentTarget;
        const tracking: Drag = {
          id: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          x: event.clientX,
          y: event.clientY,
          threshold: slideAfter[event.pointerType] ?? slideAfter.touch,
          active: false,
          hold: 0,
          frame: 0,
          rows: [],
          left: 0,
          top: 0,
          bottom: 0,
          pickedUpAt: 0,
          nearest: null,
        };
        // a mouse slides as soon as it moves; a finger or pen can also press and hold
        if (event.pointerType !== 'mouse')
          tracking.hold = window.setTimeout(() => {
            if (drag.current === tracking) pickUp(group);
          }, holdMs);
        drag.current = tracking;
      }}
      onPointerMove={(event) => {
        const tracking = drag.current;
        if (tracking?.id !== event.pointerId) return;
        tracking.x = event.clientX;
        tracking.y = event.clientY;
        if (tracking.active) {
          schedule();
          return;
        }
        const dx = Math.abs(event.clientX - tracking.startX);
        const dy = Math.abs(event.clientY - tracking.startY);
        if (dy >= tracking.threshold && dy > dx) {
          // a vertical move is the page scrolling
          clearTimeout(tracking.hold);
          drag.current = null;
          return;
        }
        if (dx >= tracking.threshold && dx > dy) pickUp(event.currentTarget);
      }}
      onPointerUp={(event) => end(event, true)}
      onPointerCancel={(event) => end(event, false)}
      onLostPointerCapture={(event) => {
        // Touch starts captured by the option itself. The slide moves capture to the group.
        if (event.target === event.currentTarget) end(event, false);
      }}
      onPointerLeave={() => {
        const tracking = drag.current;
        if (tracking && !tracking.active) {
          clearTimeout(tracking.hold);
          drag.current = null;
        }
      }}
      onContextMenu={(event) => {
        // a held press is a slide, not a request for the link or text menu
        if (drag.current?.active) event.preventDefault();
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
