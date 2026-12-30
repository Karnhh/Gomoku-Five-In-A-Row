// Rules of five-in-a-row on a 15×15 board (stones sit on line intersections).
// Shared by the client and the server, so the server re-checks every online move
// with exactly the same code as the browser.

import { isWholeBetween } from './check.ts';

/** Lines in each direction: the board has SIZE × SIZE intersections. */
export const SIZE = 15;
/** Number of intersections. Cells are numbered 0 to CELLS − 1, row by row from the top left. */
export const CELLS = SIZE * SIZE;
/** Every cell, from 0 on. */
export const ALL_CELLS: readonly number[] = Array.from({ length: CELLS }, (_, cell) => cell);
/** Stones in a row needed to win. */
export const WIN_LENGTH = 5;

/** A point of the board without a stone. */
export const EMPTY = 0;
/** The player who moves first. */
export const BLACK = 1;
/** The player who moves second. */
export const WHITE = 2;
export type Player = typeof BLACK | typeof WHITE;
/** Both players, in the order they move. */
export const PLAYERS: readonly Player[] = [BLACK, WHITE];
/** One number per cell: EMPTY, or the number of the player whose stone it is. */
export type Board = ArrayLike<number>;
/** One of the four ways a line can run, as steps of row and column. */
export type Direction = readonly [dRow: number, dCol: number];

/** The four line directions: → ↓ ↘ ↙ */
export const DIRS: readonly Direction[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** Cell number of a row and column, both counted from 0 at the top left. */
export const idx = (row: number, col: number): number => row * SIZE + col;
/** Row of a cell, from 0 at the top. */
export const rowOf = (cell: number): number => Math.floor(cell / SIZE);
/** Column of a cell, from 0 at the left. */
export const colOf = (cell: number): number => cell % SIZE;
/** True if there is such a row and column on the board. */
export const inBounds = (row: number, col: number): boolean => row >= 0 && row < SIZE && col >= 0 && col < SIZE;
/** True for the number of a cell. */
export const isCell = (value: unknown): value is number => isWholeBetween(value, 0, CELLS - 1);
/** True for a stone of a two-player game. */
export const isPlayer = (stone: number): stone is Player => stone === BLACK || stone === WHITE;
/** The opponent in a two-player game. */
export const other = (player: Player): Player => (player === BLACK ? WHITE : BLACK);
/** Who plays next after so many moves of a two-player game. */
export const playerAfter = (moves: number): Player => (moves % 2 === 0 ? BLACK : WHITE);

/** The middle row, and the middle column. */
const MIDDLE = Math.floor(SIZE / 2);
/** The center point, H8. */
export const CENTER = idx(MIDDLE, MIDDLE);

/** A new board with every cell empty. */
export function emptyBoard(): number[] {
  return new Array<number>(CELLS).fill(EMPTY);
}

/** True if `cell` is a whole number on the board and that point is empty. */
export const isValidMove = (board: Board, cell: unknown): cell is number => isCell(cell) && board[cell] === EMPTY;

/** The points next to `cell` in one direction, nearest first, that hold a stone of the same player. */
function sameColorFrom(board: Board, cell: number, [dRow, dCol]: Direction): number[] {
  const line: number[] = [];
  for (let row = rowOf(cell) + dRow, col = colOf(cell) + dCol; inBounds(row, col); row += dRow, col += dCol) {
    if (board[idx(row, col)] !== board[cell]) break;
    line.push(idx(row, col));
  }
  return line;
}

/**
 * If the stone on `cell` is part of a line of five or more, return that whole
 * line (in order). Six or more in a row also wins: the game ends the moment a
 * line reaches five.
 */
export function winningLine(board: Board, cell: number): number[] | null {
  if (board[cell] === EMPTY) return null;
  for (const [dRow, dCol] of DIRS) {
    const before = sameColorFrom(board, cell, [-dRow, -dCol]).reverse();
    const line = [...before, cell, ...sameColorFrom(board, cell, [dRow, dCol])];
    if (line.length >= WIN_LENGTH) return line;
  }
  return null;
}

/** Scan the whole board (used for positions that were set up rather than played). */
export function findWinner(board: Board): { winner: Player; line: number[] } | null {
  for (const cell of ALL_CELLS) {
    const winner = board[cell];
    const line = isPlayer(winner) && winningLine(board, cell);
    if (line) return { winner, line };
  }
  return null;
}

/** True if no empty point is left. */
export const isFull = (board: Board): boolean => ALL_CELLS.every((cell) => board[cell] !== EMPTY);

/** The board after these moves; `playerOf` says who made the move with a number, from 0 on. */
export function replay(moves: readonly number[], playerOf: (move: number) => number): number[] {
  const board = emptyBoard();
  moves.forEach((cell, move) => {
    board[cell] = playerOf(move);
  });
  return board;
}

/** Replay a two-player game; black always plays first and the colors alternate. */
export const boardFromMoves = (moves: readonly number[]): number[] => replay(moves, playerAfter);

/** The letters of the columns, from the left. */
const COLS = 'ABCDEFGHIJKLMNO';

/** "H8" style label: column letter A–O, row number 1–15 counted from the bottom. */
export function cellLabel(cell: number): string {
  return `${COLS[colOf(cell)]}${SIZE - rowOf(cell)}`;
}

/** Cell number of an "H8" style label (either case), or null if the text is not a label on the board. */
export function parseLabel(label: string): number | null {
  const parts = /^([A-Oa-o])(\d{1,2})$/.exec(label.trim());
  if (!parts) return null;
  const col = COLS.indexOf(parts[1].toUpperCase());
  const row = SIZE - Number(parts[2]);
  return inBounds(row, col) ? idx(row, col) : null;
}

/** The cells of labels with spaces, commas or full stops between them; what is no label is left out. */
export const cellsOf = (labels: string): number[] =>
  labels
    .split(/[\s.,]+/)
    .map(parseLabel)
    .filter((cell) => cell !== null);

/** Build a board from space-separated labels, e.g. boardFromLabels('H8 I9', 'G8'). */
export function boardFromLabels(blacks: string, whites: string): number[] {
  const board = emptyBoard();
  for (const cell of cellsOf(blacks)) board[cell] = BLACK;
  for (const cell of cellsOf(whites)) board[cell] = WHITE;
  return board;
}
