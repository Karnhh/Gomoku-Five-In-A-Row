import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

interface Options {
  /** the moves played so far: a new list means that a marked point is out of date */
  moves: readonly number[] | undefined;
  turn: number;
  /** a point is marked by the first tap and placed by the second */
  confirm: boolean;
  /** Places a stone; missing while nobody here may. Returns false to keep the mark. */
  place: ((cell: number) => boolean | void) | null | undefined;
}

/** What a tap on the board does, on this device and in online rooms. */
export function usePlacing({ moves, turn, confirm, place }: Options) {
  const [cell, setCell] = useState<number | null>(null);
  const open = !!place;
  useLayoutEffect(() => setCell(null), [moves, turn, open]);

  // one handler for good, so the board is drawn again only when what it shows changes
  const tap = useRef<(point: number) => void>(() => {});
  useLayoutEffect(() => {
    tap.current = (point) => {
      if (!place) return;
      if (confirm && point !== cell) setCell(point);
      else if (place(point) !== false) setCell(null);
    };
  });
  const onTap = useCallback((point: number) => tap.current(point), []);

  const marked = open ? cell : null;
  return {
    onPlay: open ? onTap : undefined,
    /** the stone to show faintly on the marked point */
    pending: useMemo(() => (marked === null ? null : { cell: marked, color: turn }), [marked, turn]),
    unmark: useCallback(() => setCell(null), []),
  };
}
