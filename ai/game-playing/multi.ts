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

import { ALL_CELLS, WIN_LENGTH } from '@gomoku/shared/rules';
import type { Board } from '@gomoku/shared/rules';
import { MAX_PLAYERS, nextActiveSeat } from '@gomoku/shared/multi';
import { searchFrom } from './alphaBeta.ts';
import type { SearchOptions, SearchResult } from './deepening.ts';
import { SearchPosition } from './position.ts';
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

/** The owner of a window nobody can complete: empty, shared by two players, or held by a player who left. */
const NOBODY = 0;
/** Different points the opponents' fours must need before one move cannot stop them. */
const TOO_MANY_THREATS = 2;

// What a window holds is kept as one number: its stones, and PER_PLAYER times the only player who can still complete it.
const PER_PLAYER = WIN_LENGTH + 1;
const lineOf = (player: number, stones: number): number => player * PER_PLAYER + stones;
/** A window with stones that nobody can complete. */
const BLOCKED = lineOf(NOBODY, 1);
/** How many different numbers there are. */
const CONTENTS = lineOf(MAX_PLAYERS + 1, 0);

/** A table by the content of a window, made from its owner and the number of stones. */
const byContent = (valueOf: (owner: number, stones: number) => number): Int32Array =>
  Int32Array.from({ length: CONTENTS }, (_, held) => valueOf(Math.floor(held / PER_PLAYER), held % PER_PLAYER));

const OWNER = byContent((owner) => owner);
/** A finished five weighs nothing, as the game is over then. */
const WEIGHT = byContent((_, stones) => EVAL_WEIGHTS[stones] ?? 0);
const IS_FOUR = byContent((_, stones) => Number(stones === FOUR));

/** How much it is worth to a player to play into a window: it extends a line of their own, or breaks another one. */
const valuesFor = (player: number): Int32Array =>
  byContent((owner, stones) => {
    if (owner === NOBODY) return stones ? 0 : ATTACK[0];
    return (owner === player ? ATTACK : DEFEND)[stones] ?? 0;
  });
const VALUES = Array.from({ length: MAX_PLAYERS + 1 }, (_, player) => valuesFor(player));

/** What a player holds on the board. */
interface Lines {
  /** Σ weights of the windows only this player can still complete */
  score: number;
  /** the empty points that would give this player five */
  fours: ReadonlySet<number>;
}

/**
 * An n-player position that keeps who holds what in every window, like Position, plus the
 * turn order (which skips players who left). MAX is the player to move at the start.
 */
export class MultiPosition extends SearchPosition {
  side: number;
  /** the player we advise */
  private readonly max: number;
  /** 1..n */
  private readonly everyone: readonly number[];
  /** next[player] = who moves after them (players who left are skipped) */
  private readonly next: readonly number[];
  /** previous[player] = who moved before them */
  private readonly previous: readonly number[];

  /** counts[player][id] = that player's stones inside a window (index 0 unused) */
  private readonly counts: readonly Int8Array[];
  /** total[id] = stones of anyone inside a window */
  private readonly total = new Int8Array(WINDOW_COUNT);
  /** holders[id] = the players with a stone in a window: bit p is set for player p */
  private readonly holders = new Uint16Array(WINDOW_COUNT);
  /** ownerOf[holders] = the only player who can still complete a window held by these, or NOBODY */
  private readonly ownerOf: Uint8Array;
  /** score[player] = Σ weights of the windows only that player can still complete */
  private readonly score: Int32Array;
  /** fours[player] = how many of these windows need only one more stone */
  private readonly fours: Int32Array;

  constructor(board: Board, { players, turn, out = [] }: Seats) {
    super();
    this.side = turn;
    this.max = turn;
    this.everyone = Array.from({ length: players }, (_, i) => i + 1);
    this.next = [NOBODY, ...this.everyone.map((player) => nextActiveSeat(player, players, out))];
    const plays = (player: number) => !out.includes(player);
    this.previous = this.next.map(
      (_, player) => this.everyone.find((before) => plays(before) && this.next[before] === player) ?? player,
    );
    this.counts = this.next.map(() => new Int8Array(WINDOW_COUNT));
    this.ownerOf = new Uint8Array(1 << this.next.length);
    for (const player of this.everyone.filter(plays)) this.ownerOf[1 << player] = player;
    this.score = new Int32Array(this.next.length);
    this.fours = new Int32Array(this.next.length);
    for (const cell of ALL_CELLS) if (this.everyone.includes(board[cell])) this.put(cell, board[cell]);
  }

  private put(cell: number, player: number): void {
    this.addStone(cell, player);
    this.change(cell, player, 1);
  }

  /** A stone of a player comes to the windows through a point (`by` is 1), or leaves them (−1). */
  private change(cell: number, player: number, by: 1 | -1): void {
    const { content, total, holders, ownerOf } = this;
    const own = this.counts[player];
    for (const id of CELL_WINDOWS[cell]) {
      this.addLine(content[id], -1);
      own[id] += by;
      total[id] += by;
      if (own[id] > 0) holders[id] |= 1 << player;
      else holders[id] &= ~(1 << player);
      const owner = ownerOf[holders[id]];
      content[id] = owner === NOBODY && total[id] > 0 ? BLOCKED : lineOf(owner, total[id]);
      this.addLine(content[id], 1);
    }
  }

  /** Adds a window with this content to the lines of its owner, or takes it away (then `sign` is negative). */
  private addLine(held: number, sign: 1 | -1): void {
    if (held < PER_PLAYER) return;
    const owner = OWNER[held];
    this.score[owner] += sign * WEIGHT[held];
    this.fours[owner] += sign * IS_FOUR[held];
  }

  make(cell: number): void {
    this.put(cell, this.side);
    this.side = this.next[this.side];
  }

  unmake(cell: number): void {
    this.side = this.previous[this.side];
    this.removeStone(cell);
    this.change(cell, this.side, -1);
  }

  isWinAt(cell: number, player: number): boolean {
    const own = this.counts[player];
    for (const id of CELL_WINDOWS[cell]) if (own[id] === WIN_LENGTH) return true;
    return false;
  }

  /** Everyone but MAX is on one team. */
  allied(one: number, another: number): boolean {
    return (one === this.max) === (another === this.max);
  }

  /** What a player holds. */
  linesOf(player: number): Lines {
    return { score: this.score[player], fours: this.gapsOf(player) };
  }

  /** The empty points that would give a player five. */
  private gapsOf(player: number): Set<number> {
    const { content } = this;
    const four = lineOf(player, FOUR);
    const gaps = new Set<number>();
    let id = content.indexOf(four);
    while (id >= 0) {
      gaps.add(this.gapIn(id));
      id = content.indexOf(four, id + 1);
    }
    return gaps;
  }

  evaluate(): number {
    const score = this.evaluateFor(this.max);
    return this.side === this.max ? score : -score;
  }

  /** Static evaluation for one player: its lines against those of the most dangerous other one. */
  evaluateFor(me: number): number {
    const settled = this.settledByFours(me);
    if (settled !== null) return settled;
    let worst = 0;
    for (const player of this.everyone) if (player !== me && this.score[player] > worst) worst = this.score[player];
    return this.score[me] - worst;
  }

  /** The score if fours decide the game by turn order (see the top of the file), or null. */
  private settledByFours(me: number): number | null {
    const { fours, everyone } = this;
    let blockers = 0;
    for (let player = this.side; player !== me && blockers < everyone.length; player = this.next[player]) {
      if (fours[player]) return -FOUR_TO_MOVE;
      blockers++;
    }
    // most positions have no fours: only then are the points they need looked up
    if (fours[me] > blockers && this.gapsOf(me).size > blockers) return FOUR_TO_MOVE;
    const threats = everyone.filter((player) => player !== me && fours[player]);
    if (!threats.length) return null;
    const gaps = new Set(threats.flatMap((player) => [...this.gapsOf(player)]));
    return gaps.size >= TOO_MANY_THREATS ? DOUBLE_FOUR_AGAINST : null;
  }

  /** Build own lines, break any one player's lines. */
  protected movesInto(): Int32Array {
    return VALUES[this.side];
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
  onDepth?: (result: SearchResult) => void,
): SearchResult => searchFrom(new MultiPosition(board, seats), options, onDepth);
