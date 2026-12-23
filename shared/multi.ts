// Rules for 3 to 8 players on the same 15×15 board, for play on one device and online.
// Players move in turn: 1, 2, …, n, then 1 again. A stone with value p on the
// board belongs to player p (0 = empty), so the board itself, the win check and
// "board full" are the same as for two players: see ./rules.ts.

import { emptyBoard, isFull, winningLine } from './rules.ts';
import type { Board } from './rules.ts';

/** Fewest players in a 3–8 player game (two players use the two-player rules and rooms). */
export const MIN_PLAYERS = 3;
/** Most players: one per stone color. */
export const MAX_PLAYERS = 8;

/** Next seat still playing, wrapping at the end of the roster. */
export function nextActiveSeat(from: number, players: number, out: readonly number[]): number {
  for (let offset = 1; offset <= players; offset++) {
    const seat = ((from - 1 + offset) % players) + 1;
    if (!out.includes(seat)) return seat;
  }
  return from;
}

/** True if `n` is a whole number from MIN_PLAYERS to MAX_PLAYERS. */
export const validPlayerCount = (n: number): boolean => Number.isInteger(n) && n >= MIN_PLAYERS && n <= MAX_PLAYERS;

/** Board of a 3–8 player game with skipped turns, where `by[i]` is the seat that placed move i. */
export function boardFromSeats(moves: readonly number[], by: readonly number[]): number[] {
  const board = emptyBoard();
  moves.forEach((cell, i) => {
    board[cell] = by[i];
  });
  return board;
}

/** How a game stands after a move: someone made five, the board is full (draw), or play goes on (null). */
export type MultiOutcome = { kind: 'five'; winner: number; line: number[] } | { kind: 'draw' } | null;

/** What a move just played on `cell` did: made five, filled the board, or neither. */
export function outcomeAfter(board: Board, cell: number): MultiOutcome {
  const line = winningLine(board, cell);
  if (line) return { kind: 'five', winner: board[cell], line };
  return isFull(board) ? { kind: 'draw' } : null;
}
