// Search for 3 to 8 players: "paranoid" α–β.
//
// Minimax and α–β are built for two players whose gains are each other's
// losses. With more players there is no single opponent. The paranoid
// assumption (Sturtevant & Korf, 2000) brings it back to two sides: the player
// we are advising is MAX, and every other player is taken to be on one team,
// MIN, whose only aim is to make MAX lose. A five by any other player therefore
// counts as a loss. That is pessimistic (real opponents also want to win
// themselves), but it makes ordinary α–β pruning work again, so the same
// iterative deepening, move ordering and time limit serve both (deepening.ts).
//
// Evaluation: for every player, count the windows of five that hold only that
// player's stones (the same features and weights as the two-player Eval), and
// score   MAX's lines − the lines of the most dangerous other player.
//
// Fours are settled by turn order, because with many players the search often
// cannot see a whole round (8 players = 8 plies before MAX moves again). From
// the side to move, in turn: an opponent who reaches their turn holding a four
// wins (nobody on the MIN team blocks a teammate); MAX wins with more open
// fours than the opponents moving before MAX can block; and if MAX's turn comes
// while the opponents' fours need two or more different blocking points, MAX
// cannot stop them all.
//
// Players who left an online game (`out`) never move again: they are skipped
// in the turn order and their lines count for nothing, but their stones still
// block everyone else's.

import { CELLS } from '@gomoku/shared/rules';
import type { Board } from '@gomoku/shared/rules';
import { DEFAULT_OPTIONS, Effort, INF, WIN, deepen } from './deepening.ts';
import type { SearchOptions, SearchResult } from './deepening.ts';
import {
  ATTACK,
  CELL_WINDOWS,
  DEFEND,
  DOUBLE_FOUR_AGAINST,
  EVAL_WEIGHTS,
  FOUR_TO_MOVE,
  SearchPosition,
  WINDOW_CELLS,
  WINDOW_COUNT,
} from './engine.ts';

/** shared by every player without a four; never written to */
const NO_FOURS: Set<number> = new Set<number>();

/**
 * An n-player position with incremental window counts, like Position in
 * engine.ts, plus the turn order (which skips players who left).
 */
export class MultiPosition extends SearchPosition {
  /** number of players */
  readonly n: number;
  /** counts[p][w] = stones of player p inside window w (index 0 unused) */
  counts: Int8Array[];
  /** total[w] = stones of anyone inside window w */
  total: Int8Array;
  /** player to move, 1..n */
  side: number;
  /** playing[p]: p still takes turns (false for players who left an online game) */
  readonly playing: boolean[];
  /** how many players still take turns */
  readonly active: number;

  constructor(board: Board, n: number, side: number, out: readonly number[] = []) {
    super();
    this.n = n;
    this.playing = Array.from({ length: n + 1 }, (_, p) => p >= 1 && !out.includes(p));
    this.active = this.playing.filter(Boolean).length;
    this.counts = Array.from({ length: n + 1 }, () => new Int8Array(WINDOW_COUNT));
    this.total = new Int8Array(WINDOW_COUNT);
    this.side = side;
    for (let cell = 0; cell < CELLS; cell++) {
      const p = board[cell];
      if (p >= 1 && p <= n) this.put(cell, p);
    }
  }

  private put(cell: number, p: number): void {
    this.addStone(cell, p);
    const cnt = this.counts[p];
    for (const w of CELL_WINDOWS[cell]) {
      cnt[w]++;
      this.total[w]++;
    }
  }

  /** The player who moves after p (players who left are skipped). */
  next(p: number): number {
    for (let k = 1; k <= this.n; k++) {
      const q = ((p - 1 + k) % this.n) + 1;
      if (this.playing[q]) return q;
    }
    return p;
  }

  /** The player who moved before p. */
  prev(p: number): number {
    for (let k = 1; k <= this.n; k++) {
      const q = ((p - 1 - k + 2 * this.n) % this.n) + 1;
      if (this.playing[q]) return q;
    }
    return p;
  }

  /** Place a stone of the side to move on `cell` and pass the turn to the next player still playing. */
  make(cell: number): void {
    this.put(cell, this.side);
    this.side = this.next(this.side);
  }

  /** Take back the last move, which was played on `cell`. */
  unmake(cell: number): void {
    this.side = this.prev(this.side);
    this.removeStone(cell);
    const cnt = this.counts[this.side];
    for (const w of CELL_WINDOWS[cell]) {
      cnt[w]--;
      this.total[w]--;
    }
  }

  /** Did player p just complete five through `cell`? */
  isWinAt(cell: number, p: number): boolean {
    const cnt = this.counts[p];
    for (const w of CELL_WINDOWS[cell]) if (cnt[w] === 5) return true;
    return false;
  }

  /**
   * The only player who can still complete window w, or 0: empty, shared by
   * two players (dead for everyone), or held by a player who left.
   */
  private owner(w: number): number {
    const t = this.total[w];
    if (t === 0) return 0;
    for (let p = 1; p <= this.n; p++) if (this.counts[p][w] === t) return this.playing[p] ? p : 0;
    return 0;
  }

  /**
   * Every player's own lines: score[p] = Σ weights of the windows only p can
   * still complete; fours[p] = the empty points that would give p five.
   */
  lineScores(): { score: number[]; fours: ReadonlySet<number>[] } {
    const score = new Array<number>(this.n + 1).fill(0);
    // a set is made only for a player who has a four (rare), since Eval runs at every leaf
    const fours: Set<number>[] = new Array<Set<number>>(this.n + 1).fill(NO_FOURS);
    for (let w = 0; w < WINDOW_COUNT; w++) {
      const p = this.owner(w);
      if (!p) continue;
      const k = this.total[w];
      score[p] += EVAL_WEIGHTS[k];
      if (k === 4) {
        if (fours[p] === NO_FOURS) fours[p] = new Set<number>();
        for (let i = 0; i < 5; i++) {
          const cell = WINDOW_CELLS[w * 5 + i];
          if (this.board[cell] === 0) fours[p].add(cell);
        }
      }
    }
    return { score, fours };
  }

  /** Static evaluation for player `me` (the MAX player of a paranoid search). */
  evaluate(me: number): number {
    const { score, fours } = this.lineScores();
    // settle fours by turn order (see the top of the file)
    let blockers = 0;
    let p = this.side;
    for (let k = 0; k < this.active; k++) {
      if (p === me) {
        if (fours[me].size > blockers) return FOUR_TO_MOVE;
        const threats = new Set<number>();
        for (let q = 1; q <= this.n; q++) if (q !== me) for (const c of fours[q]) threats.add(c);
        if (threats.size >= 2) return DOUBLE_FOUR_AGAINST;
        break;
      }
      if (fours[p].size) return -FOUR_TO_MOVE;
      blockers++;
      p = this.next(p);
    }
    let worst = 0;
    for (let q = 1; q <= this.n; q++) if (q !== me && score[q] > worst) worst = score[q];
    return score[me] - worst;
  }

  /** Cheap score of playing `cell` for the side to move: build own lines, break any one player's lines. */
  quick(cell: number): number {
    const me = this.counts[this.side];
    let s = 0;
    for (const w of CELL_WINDOWS[cell]) {
      const t = this.total[w];
      if (me[w] === t) s += ATTACK[t];
      else if (this.owner(w)) s += DEFEND[t];
    }
    return s;
  }
}

/**
 * Best moves for `turn` in an n-player position, by paranoid α–β with
 * iterative deepening. Same options and result shape as the two-player search;
 * scores are from `turn`'s point of view (WIN: it wins even if everyone else
 * plays against it; −WIN: the others together can force one of them a five).
 */
export function searchMulti(
  board: Board,
  n: number,
  turn: number,
  options: Partial<SearchOptions> = {},
  onDepth?: (r: SearchResult) => void,
  /** players who left an online game: they take no more turns */
  out: readonly number[] = [],
): SearchResult {
  const o: SearchOptions = { ...DEFAULT_OPTIONS, ...options };
  const me = turn;
  const pos = new MultiPosition(board, n, turn, out);
  const effort = new Effort(o.timeMs);
  const pv: number[][] = Array.from({ length: o.maxDepth + 3 }, () => []);

  function value(depth: number, alpha: number, beta: number, ply: number): number {
    effort.visit();
    pv[ply] = [];
    if (depth === 0) return pos.evaluate(me);
    const moves = pos.candidates(o.width, o.order);
    if (moves.length === 0) return 0; // board full: draw
    const p = pos.side;
    const max = p === me;
    let best = max ? -INF : INF;
    for (const m of moves) {
      pos.make(m);
      let v: number;
      if (pos.isWinAt(m, p)) {
        v = max ? WIN - (ply + 1) : -(WIN - (ply + 1));
        pv[ply + 1] = [];
      } else v = value(depth - 1, alpha, beta, ply + 1);
      pos.unmake(m);
      if (max ? v > best : v < best) {
        best = v;
        pv[ply] = [m, ...pv[ply + 1]];
      }
      if (o.alphaBeta) {
        if (max) {
          if (best > alpha) alpha = best;
        } else if (best < beta) beta = best;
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
      const wins = pos.isWinAt(cell, me);
      const score = wins ? WIN - 1 : value(depth - 1, alpha, INF, 1);
      pos.unmake(cell);
      return { cell, score, pv: wins ? [cell] : [cell, ...pv[1]] };
    },
    onDepth,
  );
}
