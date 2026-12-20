// Rules for 3 to 8 players on the same 15×15 board, for play on one device and online.
// Players move in turn: 1, 2, …, n, then 1 again. A stone with value p on the
// board belongs to player p (0 = empty), so the board itself, the win check and
// "board full" are the same as for two players: see ./rules.ts.

import { emptyBoard, isFull, isValidMove, winningLine } from './rules.ts';
import type { Board } from './rules.ts';

/** Fewest players in a 3–8 player game (two players use the two-player rules and rooms). */
export const MIN_PLAYERS = 3;
/** Most players: one per stone color. */
export const MAX_PLAYERS = 8;

/** Who places the stone of move number `index` (0-based) in an n-player game. */
export const playerOfMove = (index: number, n: number): number => (index % n) + 1;

/** The player after p. */
export const nextPlayer = (p: number, n: number): number => (p % n) + 1;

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

/** Replay a move list: move i belongs to player (i mod n) + 1. */
export function boardFromMovesN(moves: readonly number[], n: number): number[] {
  const board = emptyBoard();
  moves.forEach((cell, i) => {
    board[cell] = playerOfMove(i, n);
  });
  return board;
}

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

/** Replay a whole game, stopping at the first five; null outcome while it goes on. */
export function replay(moves: readonly number[], n: number): { board: number[]; outcome: MultiOutcome; turn: number } {
  const board = emptyBoard();
  let outcome: MultiOutcome = null;
  for (let i = 0; i < moves.length && !outcome; i++) {
    if (!isValidMove(board, moves[i])) throw new Error(`move ${i + 1} is not on an empty point`);
    board[moves[i]] = playerOfMove(i, n);
    outcome = outcomeAfter(board, moves[i]);
  }
  return { board, outcome, turn: playerOfMove(moves.length, n) };
}
