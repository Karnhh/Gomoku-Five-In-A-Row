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
  /** near[cell] = how many stones lie within 2 steps of cell */
  readonly near = new Int16Array(CELLS);
  /** one number per cell, see Board in shared/rules.ts */
  protected readonly board = new Int8Array(CELLS);
  /** stones on the board */
  protected stones = 0;

  /** The player to move. */
  abstract readonly side: number;
  /** Place a stone of the side to move on `cell` and pass the turn. */
  abstract make(cell: number): void;
  /** Take back the last move, which was played on `cell`. */
  abstract unmake(cell: number): void;
  /** Did this player just complete five through `cell`? */
  abstract isWinAt(cell: number, player: number): boolean;
  /** Is what is good for one of these players good for the other? */
  abstract allied(one: number, another: number): boolean;
  /** Static evaluation from the point of view of the side to move. */
  abstract evaluate(): number;
  /** Cheap score of playing `cell` for the side to move. */
  abstract quick(cell: number): number;

  /** Puts a stone on the board and counts it for the points around it. */
  protected addStone(cell: number, player: number): void {
    this.board[cell] = player;
    for (const neighbor of NEAR[cell]) this.near[neighbor]++;
    this.stones++;
  }

  /** Undoes addStone(). */
  protected removeStone(cell: number): void {
    this.board[cell] = EMPTY;
    for (const neighbor of NEAR[cell]) this.near[neighbor]--;
    this.stones--;
  }

  /** The point that is still free in a window of four stones. */
  protected gapIn(windowId: number): number {
    let at = windowId * WIN_LENGTH;
    while (this.board[WINDOW_CELLS[at]] !== EMPTY) at++;
    return WINDOW_CELLS[at];
  }

  /** All empty points within 2 steps of a stone (the center on an empty board). */
  nearbyEmpty(): number[] {
    if (this.stones === 0) return [CENTER];
    const empty: number[] = [];
    // a plain loop: this runs at every node
    for (let cell = 0; cell < CELLS; cell++) if (this.board[cell] === EMPTY && this.near[cell] > 0) empty.push(cell);
    return empty;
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
  for (const id of CELL_WINDOWS[cell]) if (counts[id] === WIN_LENGTH) return true;
  return false;
}

/**
 * A two-player position that keeps, for every window, how many stones of each
 * color it holds. make() and unmake() update only the windows through one
 * point (at most 20).
 */
export class Position extends SearchPosition {
  /** counts[player][id] = that player's stones inside a window */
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

  private put(cell: number, player: Player): void {
    this.addStone(cell, player);
    const counts = this.counts[player];
    for (const id of CELL_WINDOWS[cell]) counts[id]++;
  }

  make(cell: number): void {
    this.put(cell, this.side);
    this.side = other(this.side);
  }

  unmake(cell: number): void {
    this.side = other(this.side);
    this.removeStone(cell);
    const counts = this.counts[this.side];
    for (const id of CELL_WINDOWS[cell]) counts[id]--;
  }

  isWinAt(cell: number, player: Player): boolean {
    return completesFive(this.counts[player], cell);
  }

  allied(one: number, another: number): boolean {
    return one === another;
  }

  /** At k: the number of windows that hold exactly k stones of the player and none of the enemy. */
  features(player: Player): number[] {
    const own = this.counts[player];
    const enemy = this.counts[other(player)];
    const features = new Array<number>(WIN_LENGTH + 1).fill(0);
    for (let id = 0; id < WINDOW_COUNT; id++) if (enemy[id] === 0 && own[id] > 0) features[own[id]]++;
    return features;
  }

  evaluate(): number {
    const own = this.counts[this.side];
    const enemy = this.counts[other(this.side)];
    let score = 0;
    /** the point that stops the first four of the enemy */
    let block: number | null = null;
    let doubleFour = false;
    for (let id = 0; id < WINDOW_COUNT; id++) {
      const mine = own[id];
      const theirs = enemy[id];
      if (mine === 0) {
        score -= EVAL_WEIGHTS[theirs];
        if (theirs !== FOUR) continue;
        const gap = this.gapIn(id);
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
    for (const id of CELL_WINDOWS[cell]) {
      const mine = own[id];
      const theirs = enemy[id];
      if (theirs === 0) score += ATTACK[mine];
      if (mine === 0) score += DEFEND[theirs];
    }
    return score;
  }
}
