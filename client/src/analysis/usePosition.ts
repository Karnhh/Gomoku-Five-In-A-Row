// The position on the analysis board, with undo.
import { useState } from 'react';
import { lastOf } from '@gomoku/shared/lists';
import { useUnsavedWork } from '../newVersion.ts';
import type { Position } from './position.ts';

/** The position on the board and the ones before it. */
export function usePosition(initial: () => Position) {
  const [position, setPosition] = useState(initial);
  const [history, setHistory] = useState<Position[]>([]);
  useUnsavedWork(history.length > 0);

  /** A change that undo takes back. */
  function commit(next: Position | null) {
    if (!next) return;
    setHistory([...history, position]);
    setPosition(next);
  }

  /** Brings back the position before the last change. */
  function undo() {
    const previous = lastOf(history);
    if (!previous) return;
    setPosition(previous);
    setHistory(history.slice(0, -1));
  }

  /** The point has been looked at, and the stone on it is right. */
  const markChecked = (cell: number) =>
    setPosition({ ...position, suspects: position.suspects.filter((suspect) => suspect !== cell) });

  /** Everything is right as it was read, also on the boards that undo brings back. */
  function markAllChecked() {
    setPosition({ ...position, suspects: [] });
    setHistory(history.map((past) => ({ ...past, suspects: [] })));
  }

  return { position, canUndo: history.length > 0, commit, undo, markChecked, markAllChecked };
}
