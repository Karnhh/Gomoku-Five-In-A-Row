// Placing stones with one tap or with two.
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

interface Options {
  /** the moves played so far; once they change, a marked point is out of date */
  moves: readonly number[];
  turn: number;
  /** a point is marked by the first tap and placed by the second */
  confirm: boolean;
  /** places a stone; null while nobody here may */
  place: ((cell: number) => void) | null;
  /** the move before is still on its way, so a second tap keeps the mark */
  isBusy?: boolean;
}

/** What a tap on the board does, on this device and in online rooms. */
export function usePlacing({ moves, turn, confirm, place, isBusy = false }: Options) {
  const [cell, setCell] = useState<number | null>(null);
  const open = !!place;
  // By what the moves are, not by the list: while a clock tick waits its turn, React may build an equal
  // list again at every render, and each would bring the next render.
  const position = moves.join();
  useLayoutEffect(() => setCell(null), [position, turn, open]);

  // one handler for good, so the board is drawn again only when what it shows changes
  const tap = useRef<(point: number) => void>(() => {});
  useLayoutEffect(() => {
    tap.current = (point) => {
      if (!place) return;
      if (confirm && point !== cell) {
        setCell(point);
      } else if (!isBusy) {
        place(point);
        setCell(null);
      }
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
