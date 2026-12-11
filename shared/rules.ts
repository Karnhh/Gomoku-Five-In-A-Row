// Rules of five-in-a-row on a 15×15 board (stones sit on line intersections).
// Shared by the client and the server, so the server re-checks every online move
// with exactly the same code as the browser.

/** Lines in each direction: the board has SIZE × SIZE intersections. */
export const SIZE = 15;
/** Number of intersections. Cells are numbered 0 to CELLS − 1, row by row from the top left. */
export const CELLS = SIZE * SIZE;
/** Stones in a row needed to win. */
export const WIN_LENGTH = 5;

/** 1 = black (moves first), 2 = white. 0 on the board means empty. */
export type Player = 1 | 2;
/** One number per cell: 0 = empty, otherwise the number of the player whose stone it is. */
export type Board = ArrayLike<number>;

/** The four line directions as [dRow, dCol]: → ↓ ↘ ↙ */
export const DIRS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** Cell number of row `r` and column `c`, both counted from 0 at the top left. */
export const idx = (r: number, c: number): number => r * SIZE + c;
/** Row of a cell, from 0 at the top. */
export const rowOf = (cell: number): number => Math.floor(cell / SIZE);
/** Column of a cell, from 0 at the left. */
export const colOf = (cell: number): number => cell % SIZE;
/** True if row `r`, column `c` is on the board. */
export const inBounds = (r: number, c: number): boolean => r >= 0 && r < SIZE && c >= 0 && c < SIZE;
/** The opponent in a two-player game. */
export const other = (p: Player): Player => (p === 1 ? 2 : 1);
/** The centre point, H8. */
export const CENTER = idx(7, 7);

/** A new board with every cell empty. */
export function emptyBoard(): number[] {
  return new Array<number>(CELLS).fill(0);
}

/** True if `cell` is a whole number on the board and that point is empty. */
export function isValidMove(board: Board, cell: number): boolean {
  return Number.isInteger(cell) && cell >= 0 && cell < CELLS && board[cell] === 0;
}

/**
 * If the stone on `cell` is part of a line of five or more, return that whole
 * line (in order). Six or more in a row also wins: the game ends the moment a
 * line reaches five.
 */
export function winningLine(board: Board, cell: number): number[] | null {
  const p = board[cell];
  if (!p) return null;
  const r = rowOf(cell);
  const c = colOf(cell);
  for (const [dr, dc] of DIRS) {
    const line = [cell];
    for (let k = 1; inBounds(r + dr * k, c + dc * k) && board[idx(r + dr * k, c + dc * k)] === p; k++) {
      line.push(idx(r + dr * k, c + dc * k));
    }
    for (let k = 1; inBounds(r - dr * k, c - dc * k) && board[idx(r - dr * k, c - dc * k)] === p; k++) {
      line.unshift(idx(r - dr * k, c - dc * k));
    }
    if (line.length >= WIN_LENGTH) return line;
  }
  return null;
}

/** True if the stone on `cell` is part of five or more in a row. */
export function checkWin(board: Board, cell: number): boolean {
  return winningLine(board, cell) !== null;
}

/** Scan the whole board (used for positions that were set up rather than played). */
export function findWinner(board: Board): { winner: Player; line: number[] } | null {
  for (let cell = 0; cell < CELLS; cell++) {
    if (!board[cell]) continue;
    const line = winningLine(board, cell);
    if (line) return { winner: board[cell] as Player, line };
  }
  return null;
}

/** True if no empty point is left. */
export function isFull(board: Board): boolean {
  for (let i = 0; i < CELLS; i++) if (board[i] === 0) return false;
  return true;
}

/** Replay a move list; black always plays first and the colours alternate. */
export function boardFromMoves(moves: readonly number[]): number[] {
  const board = emptyBoard();
  moves.forEach((cell, i) => {
    board[cell] = i % 2 === 0 ? 1 : 2;
  });
  return board;
}

const COLS = 'ABCDEFGHIJKLMNO';

/** "H8" style label: column letter A–O, row number 1–15 counted from the bottom. */
export function cellLabel(cell: number): string {
  return `${COLS[colOf(cell)]}${SIZE - rowOf(cell)}`;
}

/** Cell number of an "H8" style label (either case), or null if the text is not a label on the board. */
export function parseLabel(label: string): number | null {
  const m = /^([A-Oa-o])(\d{1,2})$/.exec(label.trim());
  if (!m) return null;
  const c = COLS.indexOf(m[1].toUpperCase());
  const n = Number(m[2]);
  if (n < 1 || n > SIZE) return null;
  return idx(SIZE - n, c);
}

/** Build a board from space-separated labels, e.g. boardFromLabels('H8 I9', 'G8'). */
export function boardFromLabels(blacks: string, whites: string): number[] {
  const board = emptyBoard();
  const put = (s: string, p: Player) => {
    for (const tok of s.split(/[\s.,]+/)) {
      if (!tok) continue;
      const cell = parseLabel(tok);
      if (cell !== null) board[cell] = p;
    }
  };
  put(blacks, 1);
  put(whites, 2);
  return board;
}
