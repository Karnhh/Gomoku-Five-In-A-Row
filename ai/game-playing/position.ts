// The positions a search plays on: the stones, and counts that every move updates, so that Eval never has to rescan
// the board.
import { BLACK, CELLS, CENTER, EMPTY, WHITE, WIN_LENGTH, isPlayer, other } from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';
import type { MoveOrder } from './deepening.ts';
import {
  ATTACK,
  CELL_WINDOWS,
  DEFEND,
  DOUBLE_FOUR_AGAINST,
  EVAL_WEIGHTS,
  FOUR,
  FOUR_TO_MOVE,
  NEAR,
  WINDOW_CELLS,
  WINDOW_COUNT,
} from './windows.ts';

/** What the positions for two and for more players share: the stones, and the moves worth a look. */
export abstract class SearchPosition {
  board = new Int8Array(CELLS);
  /** near[cell] = how many stones lie within 2 steps of cell */
  near = new Int16Array(CELLS);
  /** stones on the board */
  stones = 0;

  /** The player to move. */
  abstract readonly side: number;
  /** Place a stone of the side to move on `cell` and pass the turn. */
  abstract make(cell: number): void;
  /** Take back the last move, which was played on `cell`. */
  abstract unmake(cell: number): void;
  /** Did player p just complete five through `cell`? */
  abstract isWinAt(cell: number, p: number): boolean;
  /** Is what is good for one of these players good for the other? */
  abstract allied(p: number, q: number): boolean;
  /** Static evaluation from the point of view of the side to move. */
  abstract evaluate(): number;
  /** Cheap score of playing `cell` for the side to move. */
  abstract quick(cell: number): number;

  protected addStone(cell: number, player: number): void {
    this.board[cell] = player;
    for (const n of NEAR[cell]) this.near[n]++;
    this.stones++;
  }

  protected removeStone(cell: number): void {
    this.board[cell] = EMPTY;
    for (const n of NEAR[cell]) this.near[n]--;
    this.stones--;
  }

  /** The point that is still free in a window of four stones. */
  protected gapIn(w: number): number {
    const start = w * WIN_LENGTH;
    let k = start;
    while (this.board[WINDOW_CELLS[k]] !== EMPTY) k++;
    return WINDOW_CELLS[k];
  }

  /** All empty points within 2 steps of a stone (the center on an empty board). */
  nearbyEmpty(): number[] {
    if (this.stones === 0) return [CENTER];
    const out: number[] = [];
    for (let cell = 0; cell < CELLS; cell++) if (this.board[cell] === EMPTY && this.near[cell] > 0) out.push(cell);
    return out;
  }

  /**
   * Candidate moves: the `width` most promising nearby points.
   * `order` decides the order they are searched in (the set is the same).
   */
  candidates(width: number, order: MoveOrder = 'best'): number[] {
    const scored = this.nearbyEmpty().map((cell) => ({ cell, score: this.quick(cell) }));
    scored.sort((x, y) => y.score - x.score || x.cell - y.cell);
    const top = scored.slice(0, width);
    if (order === 'index') top.sort((x, y) => x.cell - y.cell);
    else if (order === 'worst') top.reverse();
    return top.map(({ cell }) => cell);
  }
}

/** Is some window through `cell` full of the stones that `counts` counts? */
export function completesFive(counts: Int8Array, cell: number): boolean {
  for (const w of CELL_WINDOWS[cell]) if (counts[w] === WIN_LENGTH) return true;
  return false;
}

/**
 * A two-player position that keeps, for every window, how many stones of each
 * color it holds. make() and unmake() update only the windows through one
 * point (at most 20).
 */
export class Position extends SearchPosition {
  /** counts[p][w] = stones of player p inside window w */
  readonly counts: Readonly<Record<Player, Int8Array>> = {
    [BLACK]: new Int8Array(WINDOW_COUNT),
    [WHITE]: new Int8Array(WINDOW_COUNT),
  };
  /** color to move */
  side: Player;

  constructor(board: Board, side: Player) {
    super();
    this.side = side;
    for (let cell = 0; cell < CELLS; cell++) {
      const stone = board[cell];
      if (isPlayer(stone)) this.put(cell, stone);
    }
  }

  private put(cell: number, p: Player): void {
    this.addStone(cell, p);
    const counts = this.counts[p];
    for (const w of CELL_WINDOWS[cell]) counts[w]++;
  }

  make(cell: number): void {
    this.put(cell, this.side);
    this.side = other(this.side);
  }

  unmake(cell: number): void {
    this.side = other(this.side);
    this.removeStone(cell);
    const counts = this.counts[this.side];
    for (const w of CELL_WINDOWS[cell]) counts[w]--;
  }

  isWinAt(cell: number, p: Player): boolean {
    return completesFive(this.counts[p], cell);
  }

  allied(p: number, q: number): boolean {
    return p === q;
  }

  /** f[k] = number of windows holding exactly k stones of p and no enemy stone. */
  features(p: Player): number[] {
    const own = this.counts[p];
    const enemy = this.counts[other(p)];
    const f = new Array<number>(WIN_LENGTH + 1).fill(0);
    for (let w = 0; w < WINDOW_COUNT; w++) if (enemy[w] === 0 && own[w] > 0) f[own[w]]++;
    return f;
  }

  evaluate(): number {
    const own = this.counts[this.side];
    const enemy = this.counts[other(this.side)];
    let score = 0;
    let block: number | null = null;
    let doubleFour = false;
    for (let w = 0; w < WINDOW_COUNT; w++) {
      const mine = own[w];
      const theirs = enemy[w];
      if (mine === 0) {
        score -= EVAL_WEIGHTS[theirs];
        if (theirs !== FOUR) continue;
        const gap = this.gapIn(w);
        doubleFour ||= block !== null && block !== gap;
        block ??= gap;
      } else if (theirs === 0) {
        if (mine === FOUR) return FOUR_TO_MOVE;
        score += EVAL_WEIGHTS[mine];
      }
    }
    return doubleFour ? DOUBLE_FOUR_AGAINST : score;
  }

  /** Build own lines + break enemy lines. */
  quick(cell: number): number {
    const own = this.counts[this.side];
    const enemy = this.counts[other(this.side)];
    let score = 0;
    for (const w of CELL_WINDOWS[cell]) {
      const mine = own[w];
      const theirs = enemy[w];
      if (theirs === 0) score += ATTACK[mine];
      if (mine === 0) score += DEFEND[theirs];
    }
    return score;
  }
}
