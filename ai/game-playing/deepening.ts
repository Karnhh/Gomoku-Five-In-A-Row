// The options and results of a search, the clock that stops it, and iterative deepening: depth 1, 2, 3, … until the
// result is forced or time is up. What is searched at each depth is in alphaBeta.ts.

/** Score of a won position. A win found n plies ahead scores WIN − n, so a quicker win scores higher. */
export const WIN = 1_000_000;
/** No search looks this far ahead. */
const MORE_THAN_ANY_DEPTH = 1000;
/** Scores at or beyond this mean a forced win was found inside the search depth. */
export const WIN_THRESHOLD = WIN - MORE_THAN_ANY_DEPTH;
/** Larger than any score: the starting bound of α–β. */
export const INF = WIN * 10;

/**
 * Order in which candidate moves are searched: most promising first, board
 * order, or worst first (for the experiments).
 */
export type MoveOrder = 'best' | 'index' | 'worst';

/** Search settings; DEFAULT_OPTIONS holds the values the site uses. */
export interface SearchOptions {
  /** deepest iteration to run */
  maxDepth: number;
  /** stop starting new work after this many ms (Infinity = no limit) */
  timeMs: number;
  /** candidate moves per node below the root */
  width: number;
  /** candidate moves at the root (these get scores for the heatmap) */
  rootWidth: number;
  /** false: plain minimax, for comparing node counts */
  alphaBeta: boolean;
  /** order in which candidates are searched */
  order: MoveOrder;
  /** true: every root move gets an exact score (heatmap). false: root moves are pruned too. */
  exactRoot: boolean;
  /** start at this depth instead of 1 (used by the fixed-depth experiments) */
  minDepth: number;
}

/** Settings used by the site unless a caller overrides them. */
export const DEFAULT_OPTIONS: SearchOptions = {
  maxDepth: 8,
  timeMs: 1000,
  width: 10,
  rootWidth: 14,
  alphaBeta: true,
  order: 'best',
  exactRoot: true,
  minDepth: 1,
};

/** A move from the root position with its score and the line of play the search expects after it. */
export interface RootMove {
  cell: number;
  /** from the point of view of the side to move */
  score: number;
  /** principal variation: this move, then the best replies found */
  pv: number[];
}

/** The totals up to the end of one finished iteration, and what it found. */
interface Iteration {
  depth: number;
  /** positions visited */
  nodes: number;
  /** α–β cut-offs */
  cutoffs: number;
  timeMs: number;
  /** best cell */
  best: number;
  /** score of the best move for the side to move */
  score: number;
}

/**
 * Outcome of a search: the totals of its last finished iteration (depth 0 and best −1 if there was none; the time
 * includes an unfinished one), every root move's score, and all iterations for the explanation pages.
 */
export interface SearchResult extends Iteration {
  /** root moves, best first */
  moves: RootMove[];
  /** for the iterative-deepening table */
  iterations: Iteration[];
}

/** The result until the first iteration is finished. */
const NOTHING_FOUND: Readonly<SearchResult> = {
  depth: 0,
  nodes: 0,
  cutoffs: 0,
  timeMs: 0,
  best: -1,
  score: 0,
  moves: [],
  iterations: [],
};

/** Thrown inside the search when the time is up, to unwind it at once. */
const ABORT = Symbol('abort');
/** Looking at the clock at every position would cost more than the position. */
const VISITS_PER_LOOK = 1024;

/** Counts the work of one search and watches its clock. */
export class Effort {
  /** positions visited */
  private nodes = 0;
  /** α–β cut-offs */
  private cutoffs = 0;
  private readonly start = performance.now();
  private readonly deadline: number;

  constructor(timeMs: number) {
    this.deadline = this.start + timeMs;
  }

  /** Call at every position: it looks at the clock now and then and leaves the search when time is up. */
  visit(): void {
    this.nodes++;
    if (this.nodes % VISITS_PER_LOOK === 0 && this.isOver()) throw ABORT;
  }

  /** Call whenever α–β leaves out the rest of the moves. */
  countCutoff(): void {
    this.cutoffs++;
  }

  /** Is the time up? */
  isOver(): boolean {
    return performance.now() > this.deadline;
  }

  /** The time spent so far. */
  timeMs(): number {
    return performance.now() - this.start;
  }

  /** All the work so far. */
  totals(): Pick<Iteration, 'nodes' | 'cutoffs' | 'timeMs'> {
    return { nodes: this.nodes, cutoffs: this.cutoffs, timeMs: this.timeMs() };
  }
}

/** A search from its first moves on. */
export interface RootSearch {
  options: SearchOptions;
  effort: Effort;
  /** the moves to compare, the most promising first */
  rootMoves: readonly number[];
  /**
   * Searches one of them to the given depth. α is the best score so far, or −INF while every move needs an exact score.
   */
  scoreOf: (cell: number, depth: number, alpha: number) => RootMove;
}

/** One iteration: every root move at the same depth, best first. */
function rootMovesAt(depth: number, order: readonly number[], { options, scoreOf }: RootSearch): RootMove[] {
  const pruneRoot = options.alphaBeta && !options.exactRoot;
  let alpha = -INF;
  const moves = order.map((cell) => {
    const move = scoreOf(cell, depth, pruneRoot ? alpha : -INF);
    alpha = Math.max(alpha, move.score);
    return move;
  });
  return moves.sort((x, y) => y.score - x.score); // stable: ties keep the previous order
}

/**
 * Iterative deepening. `onDepth` is called after every finished iteration, so a caller can show results while the
 * search goes on.
 */
export function deepen(search: RootSearch, onDepth?: (result: SearchResult) => void): SearchResult {
  const { options, effort } = search;
  let order = search.rootMoves;
  let result: SearchResult = NOTHING_FOUND;
  if (order.length === 0) return result;

  try {
    for (let depth = Math.max(1, options.minDepth); depth <= options.maxDepth; depth++) {
      const moves = rootMovesAt(depth, order, search);
      if (options.order === 'best') order = moves.map(({ cell }) => cell);
      const [{ cell: best, score }] = moves;
      const done: Iteration = { depth, ...effort.totals(), best, score };
      result = { ...done, moves, iterations: [...result.iterations, done] };
      onDepth?.(result);
      // a forced result needs no deeper look, and past the deadline a new iteration could not finish
      if (Math.abs(score) >= WIN_THRESHOLD || effort.isOver()) break;
    }
  } catch (error) {
    if (error !== ABORT) throw error;
    // the unfinished iteration is discarded: the last complete one stands
  }
  return { ...result, timeMs: effort.timeMs() };
}
