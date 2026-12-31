// The positions a search plays on: the stones, and sums that every move updates, so that neither Eval nor the choice of
// moves has to look at the whole board again.
import {
  ALL_CELLS,
  BLACK,
  CELLS,
  CENTER,
  EMPTY,
  PLAYERS,
  WHITE,
  WIN_LENGTH,
  isPlayer,
  other,
} from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';
import { BestCells } from './bestCells.ts';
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
  /** one number per cell, see Board in shared/rules.ts */
  private readonly board = new Int8Array(CELLS);
  /** near[cell] = how many stones lie within 2 steps of cell */
  private readonly near = new Uint8Array(CELLS);
  /** stones on the board */
  private stones = 0;
  /** what each window holds, as a number that the tables of the kind of position are read by */
  protected readonly content = new Uint8Array(WINDOW_COUNT);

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
  /** By the content of a window: how much it is worth to the side to move to play into it. */
  protected abstract movesInto(): Int32Array;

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

  /** Is this an empty point within 2 steps of a stone? */
  private isNearby(cell: number): boolean {
    return this.near[cell] > 0 && this.board[cell] === EMPTY;
  }

  /** All empty points within 2 steps of a stone (the center on an empty board). */
  nearbyEmpty(): number[] {
    return this.stones === 0 ? [CENTER] : ALL_CELLS.filter((cell) => this.isNearby(cell));
  }

  /**
   * Candidate moves: the `width` most promising nearby points.
   * `order` decides the order they are searched in (the set is the same).
   */
  candidates(width: number, order: MoveOrder = 'best'): number[] {
    if (this.stones === 0) return [CENTER];
    const { content } = this;
    const values = this.movesInto();
    const best = new BestCells(width);
    // plain loops: this runs at every position that is looked into
    for (let cell = 0; cell < CELLS; cell++) {
      if (!this.isNearby(cell)) continue;
      let score = 0;
      for (const id of CELL_WINDOWS[cell]) score += values[content[id]];
      best.offer(cell, score);
    }
    if (order === 'index') best.cells.sort((x, y) => x - y);
    else if (order === 'worst') best.cells.reverse();
    return best.cells;
  }
}

// What a window holds in a game of two is kept as one number: the black stones, and WHITE_STEP for every white one.
// Everything a search asks about a window can then be read from a table.
const WHITE_STEP = WIN_LENGTH + 1;
/** How many different numbers there are. */
const CONTENTS = WHITE_STEP * WHITE_STEP;
/** What a stone adds to its windows. */
const STONE: Readonly<Record<Player, number>> = { [BLACK]: 1, [WHITE]: WHITE_STEP };

/** A table by the content of a window, made from the stones of both players in it. */
const byContent = (valueOf: (black: number, white: number) => number): Int32Array =>
  Int32Array.from({ length: CONTENTS }, (_, content) =>
    valueOf(content % WHITE_STEP, Math.floor(content / WHITE_STEP)),
  );

/** The weight of a line with so many stones; a finished five has none, as the game is over then. */
const weightOf = (stones: number): number => EVAL_WEIGHTS[stones] ?? 0;
/** What a window is worth to black. White sees the same number with the other sign. */
const WORTH = byContent((black, white) => (black && white ? 0 : weightOf(black) - weightOf(white)));
/** The player who needs only one more stone in the window, or EMPTY. */
const FOUR_OF = byContent((black, white) => {
  if (black + white !== FOUR || (black && white)) return EMPTY;
  return black ? BLACK : WHITE;
});

/** How much a move into a window is worth: it extends a line of one's own, or breaks one of the enemy. */
const moveInto = (own: number, enemy: number): number =>
  (enemy === 0 ? (ATTACK[own] ?? 0) : 0) + (own === 0 ? (DEFEND[enemy] ?? 0) : 0);
/** The same by the content of the window, for each player to move. */
const MOVE_INTO: Readonly<Record<Player, Int32Array>> = {
  [BLACK]: byContent((black, white) => moveInto(black, white)),
  [WHITE]: byContent((black, white) => moveInto(white, black)),
};

/**
 * A two-player position that keeps what every window holds, and what all of them are worth together.
 * make() and unmake() touch only the windows through one point (at most 20).
 */
export class Position extends SearchPosition {
  /** color to move */
  side: Player;
  /** the sum of WORTH over all windows */
  private worth = 0;
  /** fours[player] = how many windows that player needs only one more stone in; at EMPTY the changes of all others */
  private readonly fours = new Int32Array(PLAYERS.length + 1);

  constructor(board: Board, side: Player) {
    super();
    this.side = side;
    for (const cell of ALL_CELLS) {
      const stone = board[cell];
      if (isPlayer(stone)) this.put(cell, stone);
    }
  }

  private put(cell: number, player: Player): void {
    this.addStone(cell, player);
    this.change(cell, STONE[player]);
  }

  /** A stone comes to the windows through a point, or leaves them (then `by` is negative). */
  private change(cell: number, by: number): void {
    const { content, fours } = this;
    let { worth } = this;
    for (const id of CELL_WINDOWS[cell]) {
      const before = content[id];
      const after = before + by;
      content[id] = after;
      worth += WORTH[after] - WORTH[before];
      fours[FOUR_OF[after]]++;
      fours[FOUR_OF[before]]--;
    }
    this.worth = worth;
  }

  make(cell: number): void {
    this.put(cell, this.side);
    this.side = other(this.side);
  }

  unmake(cell: number): void {
    this.side = other(this.side);
    this.removeStone(cell);
    this.change(cell, -STONE[this.side]);
  }

  isWinAt(cell: number, player: Player): boolean {
    const five = WIN_LENGTH * STONE[player];
    for (const id of CELL_WINDOWS[cell]) if (this.content[id] === five) return true;
    return false;
  }

  allied(one: number, another: number): boolean {
    return one === another;
  }

  /** At k: the number of windows that hold exactly k stones of the player and none of the enemy. */
  features(player: Player): number[] {
    return Array.from({ length: WIN_LENGTH + 1 }, (_, stones) =>
      stones ? this.content.filter((held) => held === stones * STONE[player]).length : 0,
    );
  }

  evaluate(): number {
    const enemy = other(this.side);
    if (this.fours[this.side] > 0) return FOUR_TO_MOVE;
    if (this.fours[enemy] > 1 && this.hasTwoGaps(enemy)) return DOUBLE_FOUR_AGAINST;
    return this.side === BLACK ? this.worth : -this.worth;
  }

  /** Do the fours of a player need two different points to stop them? */
  private hasTwoGaps(player: Player): boolean {
    const four = FOUR * STONE[player];
    const first = this.content.indexOf(four);
    const gap = this.gapIn(first);
    for (let id = first; id >= 0; id = this.content.indexOf(four, id + 1)) if (this.gapIn(id) !== gap) return true;
    return false;
  }

  /** Build own lines + break enemy lines. */
  protected movesInto(): Int32Array {
    return MOVE_INTO[this.side];
  }
}
