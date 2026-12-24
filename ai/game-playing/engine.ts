// Depth-limited α–β search with a pattern-counting evaluation function.
// Pure TypeScript with no DOM access, so it runs in a Web Worker and in node tests.
//
// Everything is built on "windows": every run of 5 consecutive points on the
// board (572 of them). A window that holds k stones of one color and none of
// the other is a line that color can still complete, so counting those windows
// by k gives the features of the evaluation function.

import { CELLS, CENTER, DIRS, SIZE, idx, inBounds } from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';
import { DEFAULT_OPTIONS, Effort, INF, WIN, deepen } from './deepening.ts';
import type { MoveOrder, SearchOptions, SearchResult } from './deepening.ts';

export { WIN, WIN_THRESHOLD } from './deepening.ts';
export type { SearchOptions, SearchResult } from './deepening.ts';

/** Eval weights w[k] for a window with k own stones and no enemy stones. */
export const EVAL_WEIGHTS: readonly number[] = [0, 1, 12, 120, 1500];
/** Side to move already has four in an open window: it completes five next move. */
export const FOUR_TO_MOVE = 50_000;
/** Opponent has fours that need two different blocking points: cannot stop both. */
export const DOUBLE_FOUR_AGAINST = -40_000;

/**
 * Quick per-move score, used for move ordering and for limiting candidates:
 * ATTACK[k] for each window the move extends to k + 1 own stones…
 */
export const ATTACK: readonly number[] = [1, 4, 30, 300, 200_000];
/** …and DEFEND[k] for each window holding k enemy stones that the move breaks. */
export const DEFEND: readonly number[] = [1, 3, 20, 220, 40_000];

// ---------- precomputed geometry ----------

/** WINDOW_CELLS[w * 5 + k]: the k-th point of window w. */
export const WINDOW_CELLS: number[] = [];
/** CELL_WINDOWS[cell]: every window that contains the point. */
export const CELL_WINDOWS: number[][] = Array.from({ length: CELLS }, () => []);
for (let r = 0; r < SIZE; r++) {
  for (let c = 0; c < SIZE; c++) {
    for (const [dr, dc] of DIRS) {
      if (!inBounds(r + dr * 4, c + dc * 4)) continue;
      const w = WINDOW_CELLS.length / 5;
      for (let k = 0; k < 5; k++) {
        const cell = idx(r + dr * k, c + dc * k);
        WINDOW_CELLS.push(cell);
        CELL_WINDOWS[cell].push(w);
      }
    }
  }
}
/** Number of windows of five on the board (572). */
export const WINDOW_COUNT = WINDOW_CELLS.length / 5;

/** Points within 2 steps (a 5×5 square) of each cell. */
export const NEAR: number[][] = Array.from({ length: CELLS }, (_, cell) => {
  const r = Math.floor(cell / SIZE);
  const c = cell % SIZE;
  const out: number[] = [];
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if ((dr || dc) && inBounds(r + dr, c + dc)) out.push(idx(r + dr, c + dc));
    }
  }
  return out;
});

// ---------- positions with incremental window counts ----------

/** What the positions for two and for more players share: the stones, and the moves worth a look. */
export abstract class SearchPosition {
  board = new Int8Array(CELLS);
  /** near[cell] = how many stones lie within 2 steps of cell */
  near = new Int16Array(CELLS);
  /** stones on the board */
  stones = 0;

  /** Cheap score of playing `cell` for the side to move. */
  abstract quick(cell: number): number;

  protected addStone(cell: number, player: number): void {
    this.board[cell] = player;
    for (const n of NEAR[cell]) this.near[n]++;
    this.stones++;
  }

  protected removeStone(cell: number): void {
    this.board[cell] = 0;
    for (const n of NEAR[cell]) this.near[n]--;
    this.stones--;
  }

  /** All empty points within 2 steps of a stone (the center on an empty board). */
  nearbyEmpty(): number[] {
    if (this.stones === 0) return [CENTER];
    const out: number[] = [];
    for (let cell = 0; cell < CELLS; cell++) if (this.board[cell] === 0 && this.near[cell] > 0) out.push(cell);
    return out;
  }

  /**
   * Candidate moves: the `width` most promising nearby points.
   * `order` decides the order they are searched in (the set is the same).
   */
  candidates(width: number, order: MoveOrder = 'best'): number[] {
    const scored = this.nearbyEmpty().map((cell) => ({ cell, s: this.quick(cell) }));
    scored.sort((x, y) => y.s - x.s || x.cell - y.cell);
    const top = scored.slice(0, width);
    if (order === 'index') top.sort((x, y) => x.cell - y.cell);
    else if (order === 'worst') top.reverse();
    return top.map((x) => x.cell);
  }
}

/**
 * A two-player position that keeps, for every window, how many stones of each
 * color it holds. make() and unmake() update only the windows through one
 * point (at most 20), so Eval never has to rescan the board.
 */
export class Position extends SearchPosition {
  /** counts[p-1][w] = stones of player p inside window w */
  counts: [Int8Array, Int8Array];
  /** color to move */
  side: Player;

  constructor(board: Board, side: Player) {
    super();
    this.counts = [new Int8Array(WINDOW_COUNT), new Int8Array(WINDOW_COUNT)];
    this.side = side;
    for (let cell = 0; cell < CELLS; cell++) {
      const p = board[cell];
      if (p === 1 || p === 2) this.put(cell, p);
    }
  }

  private put(cell: number, p: Player): void {
    this.addStone(cell, p);
    const cnt = this.counts[p - 1];
    for (const w of CELL_WINDOWS[cell]) cnt[w]++;
  }

  /** Place a stone of the side to move on `cell` and pass the turn. */
  make(cell: number): void {
    this.put(cell, this.side);
    this.side = this.side === 1 ? 2 : 1;
  }

  /** Take back the last move, which was played on `cell`. */
  unmake(cell: number): void {
    this.side = this.side === 1 ? 2 : 1;
    this.removeStone(cell);
    const cnt = this.counts[this.side - 1];
    for (const w of CELL_WINDOWS[cell]) cnt[w]--;
  }

  /** Did player p just complete five through `cell`? */
  isWinAt(cell: number, p: Player): boolean {
    const cnt = this.counts[p - 1];
    for (const w of CELL_WINDOWS[cell]) if (cnt[w] === 5) return true;
    return false;
  }

  /** f[k] = number of windows holding exactly k stones of p and no enemy stone. */
  features(p: Player): number[] {
    const me = this.counts[p - 1];
    const op = this.counts[2 - p];
    const f = [0, 0, 0, 0, 0, 0];
    for (let w = 0; w < WINDOW_COUNT; w++) if (op[w] === 0 && me[w] > 0) f[me[w]]++;
    return f;
  }

  /** Static evaluation from the point of view of the side to move. */
  evaluate(): number {
    const me = this.counts[this.side - 1];
    const op = this.counts[2 - this.side];
    let score = 0;
    let block = -1;
    let doubleFour = false;
    for (let w = 0; w < WINDOW_COUNT; w++) {
      const a = me[w];
      const b = op[w];
      if (b === 0) {
        if (a === 4) return FOUR_TO_MOVE;
        score += EVAL_WEIGHTS[a];
      } else if (a === 0) {
        score -= EVAL_WEIGHTS[b];
        if (b === 4) {
          let e = -1;
          for (let k = 0; k < 5; k++) if (this.board[WINDOW_CELLS[w * 5 + k]] === 0) e = WINDOW_CELLS[w * 5 + k];
          if (block === -1) block = e;
          else if (block !== e) doubleFour = true;
        }
      }
    }
    return doubleFour ? DOUBLE_FOUR_AGAINST : score;
  }

  /** Cheap score of playing `cell` for the side to move: build own lines + break enemy lines. */
  quick(cell: number): number {
    const me = this.counts[this.side - 1];
    const op = this.counts[2 - this.side];
    let s = 0;
    for (const w of CELL_WINDOWS[cell]) {
      const a = me[w];
      const b = op[w];
      if (b === 0) s += ATTACK[a];
      if (a === 0) s += DEFEND[b];
    }
    return s;
  }
}

// ---------- search ----------

/**
 * Best moves for `turn`, by negamax with α–β pruning and iterative deepening:
 * depth 1, 2, 3, … until `maxDepth`, a forced result, or the time limit.
 * `onDepth` is called after every finished iteration, so a caller can show
 * results while the search goes on.
 */
export function search(
  board: Board,
  turn: Player,
  options: Partial<SearchOptions> = {},
  onDepth?: (r: SearchResult) => void,
): SearchResult {
  const o: SearchOptions = { ...DEFAULT_OPTIONS, ...options };
  const pos = new Position(board, turn);
  const effort = new Effort(o.timeMs);
  const pv: number[][] = Array.from({ length: o.maxDepth + 3 }, () => []);

  function negamax(depth: number, alpha: number, beta: number, ply: number): number {
    effort.visit();
    pv[ply] = [];
    if (depth === 0) return pos.evaluate();
    const moves = pos.candidates(o.width, o.order);
    if (moves.length === 0) return 0; // board full: draw
    const me = pos.side;
    let best = -INF;
    for (const m of moves) {
      pos.make(m);
      let v: number;
      if (pos.isWinAt(m, me)) {
        v = WIN - (ply + 1);
        pv[ply + 1] = [];
      } else v = -negamax(depth - 1, -beta, -alpha, ply + 1);
      pos.unmake(m);
      if (v > best) {
        best = v;
        pv[ply] = [m, ...pv[ply + 1]];
      }
      if (o.alphaBeta) {
        if (best > alpha) alpha = best;
        if (alpha >= beta) {
          effort.cutoffs++;
          break;
        }
      }
    }
    return best;
  }

  return deepen(
    o,
    effort,
    pos.candidates(o.rootWidth, o.order),
    (cell, depth, alpha) => {
      pos.make(cell);
      const wins = pos.isWinAt(cell, turn);
      const score = wins ? WIN - 1 : -negamax(depth - 1, -INF, -alpha, 1);
      pos.unmake(cell);
      return { cell, score, pv: wins ? [cell] : [cell, ...pv[1]] };
    },
    onDepth,
  );
}

// ---------- small explicit tree (for the sub-tree view) ----------

/** One node of the explicit tree drawn by the sub-tree view. */
export interface TreeNode {
  /** move that leads to this node (-1 for the root) */
  move: number;
  /** depth below the root (0 = the root) */
  ply: number;
  /** value from the root player's point of view; null if the node was pruned */
  value: number | null;
  /** α–β skipped this move, so it has no value and no children */
  pruned: boolean;
  /** this move completes five */
  win: boolean;
  /** on the principal variation */
  best: boolean;
  /** the moves searched from here, in search order */
  children: TreeNode[];
}

/** The tree from buildTree() with totals for the caption under the view. */
export interface SubTree {
  root: TreeNode;
  /** leaves that got a value: a static evaluation, or a five */
  evaluated: number;
  /** moves α–β did not need to look at */
  pruned: number;
  /** leaves drawn in the tree: evaluated + pruned */
  leaves: number;
}

/**
 * Build the top of the game tree from a position: `depth` plies, `width` moves
 * per node, searched with α–β. Leaves get Eval; moves that α–β never looked at
 * are kept in the tree and flagged as pruned so the view can show them.
 */
export function buildTree(board: Board, turn: Player, width: number, depth = 2): SubTree {
  const pos = new Position(board, turn);
  let evaluated = 0;
  let pruned = 0;
  let leaves = 0;

  function rec(move: number, d: number, alpha: number, beta: number, ply: number): TreeNode {
    const node: TreeNode = { move, ply, value: null, pruned: false, win: false, best: false, children: [] };
    if (d === 0) {
      const v = pos.evaluate();
      node.value = pos.side === turn ? v : -v;
      evaluated++;
      leaves++;
      return node;
    }
    const maximizing = pos.side === turn;
    const me = pos.side;
    let best = maximizing ? -INF : INF;
    let cut = false;
    for (const m of pos.candidates(width, 'best')) {
      if (cut) {
        node.children.push({ move: m, ply: ply + 1, value: null, pruned: true, win: false, best: false, children: [] });
        pruned++;
        leaves++;
        continue;
      }
      pos.make(m);
      let child: TreeNode;
      if (pos.isWinAt(m, me)) {
        const v = WIN - (ply + 1);
        child = {
          move: m,
          ply: ply + 1,
          value: maximizing ? v : -v,
          pruned: false,
          win: true,
          best: false,
          children: [],
        };
        evaluated++;
        leaves++;
      } else {
        child = rec(m, d - 1, alpha, beta, ply + 1);
      }
      pos.unmake(m);
      node.children.push(child);
      const v = child.value as number;
      if (maximizing) {
        if (v > best) best = v;
        if (best > alpha) alpha = best;
      } else {
        if (v < best) best = v;
        if (best < beta) beta = best;
      }
      if (alpha >= beta) cut = true;
    }
    node.value = node.children.length ? best : 0;
    return node;
  }

  const root = rec(-1, depth, -INF, INF, 0);
  // mark the principal variation
  let n: TreeNode | undefined = root;
  while (n) {
    n.best = true;
    const parent: TreeNode = n;
    n = parent.children.find((ch) => !ch.pruned && ch.value === parent.value);
  }
  return { root, evaluated, pruned, leaves };
}

/** Eval feature counts for both colors, for the explanation widgets. */
export function evalBreakdown(board: Board, turn: Player) {
  const pos = new Position(board, turn);
  return { black: pos.features(1), white: pos.features(2), score: pos.evaluate(), candidates: pos.nearbyEmpty() };
}
