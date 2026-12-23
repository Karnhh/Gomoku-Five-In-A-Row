// What the searches for two and for more players share: their options and results, the clock that
// stops them, and iterative deepening: depth 1, 2, 3, … until the result is forced or time is up.

/** Score of a won position. A win found n plies ahead scores WIN − n, so a quicker win scores higher. */
export const WIN = 1_000_000;
/** Scores at or beyond this mean a forced win was found inside the search depth. */
export const WIN_THRESHOLD = WIN - 1000;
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

/** Outcome of a search: the best move, every root move's score, and counters for the explanation pages. */
export interface SearchResult {
  /** deepest fully finished iteration (0 = nothing finished) */
  depth: number;
  /** best cell, or -1 if there was no move to search */
  best: number;
  /** score of the best move for the side to move */
  score: number;
  /** root moves, best first */
  moves: RootMove[];
  /** positions visited, up to the last finished iteration */
  nodes: number;
  /** α–β cut-offs, up to the last finished iteration */
  cutoffs: number;
  /** total time spent, including an unfinished last iteration */
  timeMs: number;
  /** per-iteration totals, for the iterative-deepening table */
  iterations: { depth: number; nodes: number; cutoffs: number; timeMs: number; best: number; score: number }[];
}

/** Thrown inside the search when the time is up, to unwind it at once. */
const ABORT = Symbol('abort');

/** Counts the work of one search and watches its clock. */
export class Effort {
  nodes = 0;
  cutoffs = 0;
  private readonly start = performance.now();
  private readonly deadline: number;

  constructor(timeMs: number) {
    this.deadline = this.start + timeMs;
  }

  /** Call at every position: it looks at the clock now and then and leaves the search when time is up. */
  visit(): void {
    if ((++this.nodes & 1023) === 0 && this.isOver()) throw ABORT;
  }

  isOver(): boolean {
    return performance.now() > this.deadline;
  }

  timeMs(): number {
    return performance.now() - this.start;
  }
}

/**
 * Iterative deepening over the root moves. `scoreOf` searches one of them to the
 * given depth; α is the best score so far, or −INF while every move needs an exact
 * score. `onDepth` is called after every finished iteration, so a caller can show
 * results while the search goes on.
 */
export function deepen(
  options: SearchOptions,
  effort: Effort,
  rootMoves: number[],
  scoreOf: (cell: number, depth: number, alpha: number) => RootMove,
  onDepth?: (r: SearchResult) => void,
): SearchResult {
  const result: SearchResult = {
    depth: 0,
    best: -1,
    score: 0,
    moves: [],
    nodes: 0,
    cutoffs: 0,
    timeMs: 0,
    iterations: [],
  };
  if (rootMoves.length === 0) return result;
  const pruneRoot = options.alphaBeta && !options.exactRoot;

  try {
    for (let depth = Math.max(1, options.minDepth); depth <= options.maxDepth; depth++) {
      const moves: RootMove[] = [];
      let alpha = -INF;
      for (const cell of rootMoves) {
        const move = scoreOf(cell, depth, pruneRoot ? alpha : -INF);
        moves.push(move);
        if (move.score > alpha) alpha = move.score;
      }
      moves.sort((x, y) => y.score - x.score); // stable: ties keep the previous order
      if (options.order === 'best') rootMoves = moves.map((x) => x.cell);
      const [{ cell: best, score }] = moves;
      const { nodes, cutoffs } = effort;
      const timeMs = effort.timeMs();
      Object.assign(result, { depth, moves, best, score, nodes, cutoffs, timeMs });
      result.iterations.push({ depth, nodes, cutoffs, timeMs, best, score });
      onDepth?.({ ...result, iterations: [...result.iterations] });
      // a forced result needs no deeper look, and past the deadline a new iteration could not finish
      if (Math.abs(score) >= WIN_THRESHOLD || effort.isOver()) break;
    }
  } catch (e) {
    if (e !== ABORT) throw e;
    // the unfinished iteration is discarded: the last complete one stands
  }
  result.timeMs = effort.timeMs();
  return result;
}
