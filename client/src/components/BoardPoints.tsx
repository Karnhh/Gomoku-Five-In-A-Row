// The points of a board that can be pressed.
import { useRef } from 'react';
import type { PointerEvent } from 'react';
import { cellLabel } from '@gomoku/shared/rules';
import { STEP, xOf, yOf } from './boardGeometry.ts';

interface Props {
  cells: readonly number[];
  onPlay: (cell: number) => void;
  /** a mouse or a hovering pen is over a point, or over none any more */
  onHover: (change: (hovered: number | null) => number | null) => void;
}

/** Any click this soon after a tap was taken is part of that tap. */
const SAME_TAP_MS = 800;
/** A finger that moves further is scrolling the page, not playing. */
const STILL_PX = 10;

/** Safari sometimes zooms the page on two quick taps in spite of touch-action, which moves the board
    under the next tap. A tap taken as a move has no other effect. Pinch zoom still works. */
const noZoom = (event: TouchEvent) => event.preventDefault();

/**
 * A finger's or pen's tap is taken on pointerup, not click: Safari on iOS swallows the second
 * of two quick taps (a move and its confirming tap) as a double-tap gesture, but always sends
 * the pointer events. Any click right after is skipped: once a confirmed stone takes its point
 * away, Safari moves that click to the nearest point still open, which would start a move
 * nobody tapped.
 */
function useTaps(onPlay: (cell: number) => void) {
  const press = useRef<{ id: number; cell: number; x: number; y: number } | null>(null);
  const takenAt = useRef(-Infinity);
  return {
    onClick(cell: number) {
      if (performance.now() - takenAt.current >= SAME_TAP_MS) onPlay(cell);
    },
    onDown(event: PointerEvent, cell: number) {
      if (event.pointerType === 'mouse') return;
      press.current = { id: event.pointerId, cell, x: event.clientX, y: event.clientY };
    },
    onUp(event: PointerEvent, cell: number) {
      const down = press.current;
      press.current = null;
      if (event.pointerType === 'mouse' || down?.id !== event.pointerId || down.cell !== cell) return;
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > STILL_PX) return;
      takenAt.current = performance.now();
      // On the circle itself: a confirmed stone removes it before touchend reaches the board.
      event.currentTarget.addEventListener('touchend', noZoom as EventListener, { once: true, passive: false });
      onPlay(cell);
    },
    onCancel() {
      press.current = null;
    },
  };
}

/** An invisible circle on every point that can be pressed. */
export function BoardPoints({ cells, onPlay, onHover }: Props) {
  const taps = useTaps(onPlay);
  return cells.map((cell) => (
    <circle
      key={cell}
      className="hit"
      cx={xOf(cell)}
      cy={yOf(cell)}
      r={STEP / 2}
      onClick={() => taps.onClick(cell)}
      onPointerDown={(event) => taps.onDown(event, cell)}
      onPointerUp={(event) => taps.onUp(event, cell)}
      onPointerCancel={taps.onCancel}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') onHover(() => cell);
      }}
      onPointerLeave={() => onHover((hovered) => (hovered === cell ? null : hovered))}
    >
      <title>{cellLabel(cell)}</title>
    </circle>
  ));
}
