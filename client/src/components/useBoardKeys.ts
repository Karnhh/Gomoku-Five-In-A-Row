// Playing with the keyboard.
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { CENTER, SIZE, colOf, idx, rowOf } from '@gomoku/shared/rules';
import type { View } from '../data/positions.ts';

/** Where the focus may go unless only a part of the board is shown. */
const WHOLE_BOARD: View = [0, 0, SIZE - 1, SIZE - 1];

/** Rows and columns to go. */
const ARROWS: Readonly<Partial<Record<string, readonly [number, number]>>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/** The value, or the bound that it lies beyond. */
const within = (value: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, value));

interface Options {
  /** where the focus begins */
  start: number | null | undefined;
  view: View | undefined;
  /** Enter or Space on the point in focus; missing while nothing can be placed */
  onChoose: ((cell: number) => void) | undefined;
}

/** The keyboard on the board: arrow keys move the focus from point to point, Enter and Space choose. */
export function useBoardKeys({ start, view = WHOLE_BOARD, onChoose }: Options) {
  const [focus, setFocus] = useState(start ?? CENTER);
  const [isShown, setIsShown] = useState(false);

  function onKeyDown(event: KeyboardEvent) {
    // with Alt, Ctrl or Cmd the arrows belong to the browser, such as Back
    if (!onChoose || event.altKey || event.ctrlKey || event.metaKey) return;
    const arrow = ARROWS[event.key];
    if (!arrow && event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    setIsShown(true);
    if (!arrow) return onChoose(focus);
    const [top, left, bottom, right] = view;
    const [down, along] = arrow;
    setFocus(idx(within(rowOf(focus) + down, top, bottom), within(colOf(focus) + along, left, right)));
  }

  /** `focus` is null until the keyboard is used, and again after a press or once the board has lost the focus. */
  return { focus: isShown ? focus : null, onKeyDown, hide: () => setIsShown(false) };
}
