// Depth-limited α–β search, for two players and for more. It is written as negamax: a score is always from the point of
// view of the side to move, so every player looks for the highest one, and what is good for one side is bad for the
// other. With more than two players there are still two sides, see multi.ts; between two moves of the same side the
// score keeps its sign.
import { DEFAULT_OPTIONS, Effort, INF, WIN, deepen } from './deepening.ts';
import type { RootMove, SearchOptions, SearchResult } from './deepening.ts';
import type { SearchPosition } from './position.ts';

/** The score of a full board without a five. */
const DRAW = 0;

/** One search: it plays moves on its position, and takes every one of them back, also if it is stopped (takeBack). */
class AlphaBeta {
  private readonly position: SearchPosition;
  private readonly options: SearchOptions;
  private readonly effort: Effort;
  /** moves made since the root */
  private ply = 0;
  /** played[n]: move n + 1 since the root; those up to `ply` are on the board */
  private readonly played: number[] = [];
  /** line[ply]: the best line of play found from that ply on */
  private readonly line: number[][] = [];

  constructor(position: SearchPosition, options: SearchOptions, effort: Effort) {
    this.position = position;
    this.options = options;
    this.effort = effort;
  }

  /** The score of a root move for the player who makes it, sure of `alpha` by another one. */
  rootMove(cell: number, depth: number, alpha: number): RootMove {
    const score = this.play(cell, depth, alpha, INF);
    return { cell, score, pv: [cell, ...this.line[1]] };
  }

  /** Takes back the moves of a search that was left in the middle: the position is again as it was given. */
  takeBack(): void {
    while (this.ply > 0) this.position.unmake(this.played[--this.ply]);
  }

  /** The score of playing `cell` and looking `depth` plies ahead, that move included. */
  private play(cell: number, depth: number, alpha: number, beta: number): number {
    const position = this.position;
    const player = position.side;
    position.make(cell);
    this.played[this.ply++] = cell;
    let score: number;
    if (position.isWinAt(cell, player)) {
      this.line[this.ply] = [];
      score = WIN - this.ply;
    } else if (position.allied(player, position.side)) {
      score = this.best(depth - 1, alpha, beta);
    } else {
      score = -this.best(depth - 1, -beta, -alpha);
    }
    this.ply--;
    position.unmake(cell);
    return score;
  }

  /** The score of the position for the side to move, if it plays its best. */
  private best(depth: number, alpha: number, beta: number): number {
    const { width, order, alphaBeta } = this.options;
    this.effort.visit();
    this.line[this.ply] = [];
    if (depth === 0) return this.position.evaluate();
    const moves = this.position.candidates(width, order);
    if (moves.length === 0) return DRAW;
    let best = -INF;
    let sureOf = alpha;
    for (const cell of moves) {
      const score = this.play(cell, depth, sureOf, beta);
      if (score > best) {
        best = score;
        this.line[this.ply] = [cell, ...this.line[this.ply + 1]];
      }
      if (!alphaBeta) continue;
      sureOf = Math.max(sureOf, best);
      if (sureOf >= beta) {
        this.effort.countCutoff(); // the other side has a better choice earlier and will not let it come to this
        break;
      }
    }
    return best;
  }
}

/**
 * Best moves for the side to move, by α–β pruning and iterative deepening: depth 1, 2, 3, … until `maxDepth`, a forced
 * result, or the time limit. `onDepth` is called after every finished iteration. However the search ends, the position is
 * left as it was given.
 */
export function searchFrom(
  position: SearchPosition,
  options: Partial<SearchOptions>,
  onDepth?: (result: SearchResult) => void,
): SearchResult {
  const all: SearchOptions = { ...DEFAULT_OPTIONS, ...options };
  const effort = new Effort(all.timeMs);
  const alphaBeta = new AlphaBeta(position, all, effort);
  try {
    return deepen(
      {
        options: all,
        effort,
        rootMoves: position.candidates(all.rootWidth, all.order),
        scoreOf: (cell, depth, alpha) => alphaBeta.rootMove(cell, depth, alpha),
      },
      onDepth,
    );
  } finally {
    alphaBeta.takeBack();
  }
}
