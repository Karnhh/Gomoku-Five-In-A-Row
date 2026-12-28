// Search for 3 to 8 players: "paranoid" α–β.
//
// Minimax and α–β are built for two players whose gains are each other's
// losses. With more players there is no single opponent. The paranoid
// assumption (Sturtevant & Korf, 2000) brings it back to two sides: the player
// we are advising is MAX, and every other player is taken to be on one team,
// MIN, whose only aim is to make MAX lose. A five by any other player therefore
// counts as a loss. That is pessimistic (real opponents also want to win
// themselves), but it makes ordinary α–β pruning work again, so the same
// search, move ordering and time limit serve both (alphaBeta.ts, deepening.ts).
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

import { CELLS, EMPTY } from '@gomoku/shared/rules';
import type { Board } from '@gomoku/shared/rules';
import { nextActiveSeat } from '@gomoku/shared/multi';
import { searchFrom } from './alphaBeta.ts';
import type { SearchOptions, SearchResult } from './deepening.ts';
import { SearchPosition, completesFive } from './position.ts';
import {
  ATTACK,
  CELL_WINDOWS,
  DEFEND,
  DOUBLE_FOUR_AGAINST,
  EVAL_WEIGHTS,
  FOUR,
  FOUR_TO_MOVE,
  WINDOW_COUNT,
} from './windows.ts';

/** Who sits at the board. */
export interface Seats {
  /** number of players */
  players: number;
  /** player to move, 1..players */
  turn: number;
  /** players who left an online game: they take no more turns */
  out?: readonly number[];
}

/** A window nobody can complete: empty, shared by two players, or held by a player who left. */
const NOBODY = 0;
/** Different points the opponents' fours must need before one move cannot stop them. */
const TOO_MANY_THREATS = 2;
/** shared by every player without a four; never written to */
const NO_FOURS: ReadonlySet<number> = new Set<number>();

/** Every player's own lines. */
interface Lines {
  /** score[p] = Σ weights of the windows only p can still complete */
  score: number[];
  /** fours[p] = the empty points that would give p five */
  fours: ReadonlySet<number>[];
}

/**
 * An n-player position with incremental window counts, like Position, plus the
 * turn order (which skips players who left). MAX is the player to move at the start.
 */
export class MultiPosition extends SearchPosition {
  /** counts[p][w] = stones of player p inside window w (index 0 unused) */
  readonly counts: readonly Int8Array[];
  /** total[w] = stones of anyone inside window w */
  readonly total = new Int8Array(WINDOW_COUNT);
  side: number;
  readonly #max: number;
  /** 1..n */
  readonly #everyone: readonly number[];
  /** #plays[p]: p still takes turns */
  readonly #plays: readonly boolean[];
  /** #next[p] = who moves after p (players who left are skipped) */
  readonly #next: readonly number[];
  /** #previous[p] = who moved before p */
  readonly #previous: readonly number[];

  constructor(board: Board, { players, turn, out = [] }: Seats) {
    super();
    this.side = turn;
    this.#max = turn;
    this.#everyone = Array.from({ length: players }, (_, i) => i + 1);
    this.#plays = [NOBODY, ...this.#everyone].map((p) => p !== NOBODY && !out.includes(p));
    this.counts = this.#plays.map(() => new Int8Array(WINDOW_COUNT));
    this.#next = [NOBODY, ...this.#everyone.map((p) => nextActiveSeat(p, players, out))];
    this.#previous = this.#next.map((_, p) => this.#everyone.find((q) => this.#plays[q] && this.#next[q] === p) ?? p);
    for (let cell = 0; cell < CELLS; cell++)
      if (this.counts[board[cell]] && board[cell] !== EMPTY) this.put(cell, board[cell]);
  }

  private put(cell: number, p: number): void {
    this.addStone(cell, p);
    const counts = this.counts[p];
    for (const w of CELL_WINDOWS[cell]) {
      counts[w]++;
      this.total[w]++;
    }
  }

  make(cell: number): void {
    this.put(cell, this.side);
    this.side = this.#next[this.side];
  }

  unmake(cell: number): void {
    this.side = this.#previous[this.side];
    this.removeStone(cell);
    const counts = this.counts[this.side];
    for (const w of CELL_WINDOWS[cell]) {
      counts[w]--;
      this.total[w]--;
    }
  }

  isWinAt(cell: number, p: number): boolean {
    return completesFive(this.counts[p], cell);
  }

  /** Everyone but MAX is on one team. */
  allied(p: number, q: number): boolean {
    return (p === this.#max) === (q === this.#max);
  }

  /** The only player who can still complete window w, or NOBODY. */
  private owner(w: number): number {
    const stones = this.total[w];
    if (stones === 0) return NOBODY;
    // a plain loop: this runs for every window of every leaf
    for (let p = 1; p < this.counts.length; p++) if (this.counts[p][w] === stones) return this.#plays[p] ? p : NOBODY;
    return NOBODY;
  }

  lineScores(): Lines {
    const score = new Array<number>(this.counts.length).fill(0);
    // a set is made only for a player who has a four (rare), since Eval runs at every leaf
    const fours = new Array<ReadonlySet<number>>(this.counts.length).fill(NO_FOURS);
    for (let w = 0; w < WINDOW_COUNT; w++) {
      const p = this.owner(w);
      if (p === NOBODY) continue;
      const stones = this.total[w];
      score[p] += EVAL_WEIGHTS[stones];
      if (stones === FOUR) fours[p] = new Set(fours[p]).add(this.gapIn(w));
    }
    return { score, fours };
  }

  evaluate(): number {
    const score = this.evaluateFor(this.#max);
    return this.side === this.#max ? score : -score;
  }

  /** Static evaluation for one player: its lines against those of the most dangerous other one. */
  evaluateFor(me: number): number {
    const { score, fours } = this.lineScores();
    const settled = this.settledByFours(me, fours);
    if (settled !== null) return settled;
    let worst = 0;
    for (const p of this.#everyone) if (p !== me && score[p] > worst) worst = score[p];
    return score[me] - worst;
  }

  /** The score if fours decide the game by turn order (see the top of the file), or null. */
  private settledByFours(me: number, fours: Lines['fours']): number | null {
    let blockers = 0;
    for (let p = this.side; p !== me && blockers < this.#everyone.length; p = this.#next[p]) {
      if (fours[p].size) return -FOUR_TO_MOVE;
      blockers++;
    }
    if (fours[me].size > blockers) return FOUR_TO_MOVE;
    const threats = new Set(this.#everyone.flatMap((p) => (p === me ? [] : [...fours[p]])));
    return threats.size >= TOO_MANY_THREATS ? DOUBLE_FOUR_AGAINST : null;
  }

  /** Build own lines, break any one player's lines. */
  quick(cell: number): number {
    const own = this.counts[this.side];
    let score = 0;
    for (const w of CELL_WINDOWS[cell]) {
      const stones = this.total[w];
      if (stones === own[w]) score += ATTACK[stones];
      else if (this.owner(w) !== NOBODY) score += DEFEND[stones];
    }
    return score;
  }
}

/**
 * Best moves for the player to move, by paranoid α–β; see searchFrom(). Same
 * options and result shape as the two-player search; scores are from that
 * player's point of view (WIN: it wins even if everyone else plays against it;
 * −WIN: the others together can force one of them a five).
 */
export const searchMulti = (
  board: Board,
  seats: Seats,
  options: Partial<SearchOptions> = {},
  onDepth?: (r: SearchResult) => void,
): SearchResult => searchFrom(new MultiPosition(board, seats), options, onDepth);
