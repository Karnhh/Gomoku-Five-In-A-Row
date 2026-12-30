// What the explanation pages draw: the top of the game tree from a position, and the numbers behind its evaluation.
import { BLACK, WHITE } from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';
import { INF, WIN } from './deepening.ts';
import { Position } from './position.ts';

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
type SearchedNode = TreeNode & { value: number };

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

/** What the root player (α) and the opponent (β) can already be sure of. */
type Bounds = { alpha: number; beta: number };

/** The "move" that leads to the root. */
const NO_MOVE = -1;

/** A node without children that is on no best line yet. */
const node = <V extends number | null>(move: number, ply: number, value: V): TreeNode & { value: V } => ({
  move,
  ply,
  value,
  pruned: false,
  win: false,
  best: false,
  children: [],
});

/** The child that a node has its value from. */
const nextOnBestLine = (parent: TreeNode): TreeNode | undefined =>
  parent.children.find((child) => !child.pruned && child.value === parent.value);

/** Searches a small tree with α–β, and keeps the moves it never looked at as pruned leaves. */
class TreeBuilder {
  private evaluated = 0;
  private pruned = 0;
  private readonly position: Position;
  private readonly rootPlayer: Player;
  private readonly width: number;

  constructor(position: Position, width: number) {
    this.position = position;
    this.rootPlayer = position.side;
    this.width = width;
  }

  /** The tree `depth` plies deep, with its best line marked. */
  build(depth: number): SubTree {
    const root = this.grow(NO_MOVE, 0, depth, { alpha: -INF, beta: INF });
    for (let next: TreeNode | undefined = root; next; next = nextOnBestLine(next)) next.best = true;
    const { evaluated, pruned } = this;
    return { root, evaluated, pruned, leaves: evaluated + pruned };
  }

  /** The node reached by `move`, with `depth` plies below it. */
  private grow(move: number, ply: number, depth: number, bounds: Bounds): SearchedNode {
    if (depth === 0) return this.leaf(move, ply);
    const isMax = this.isMax();
    let { alpha, beta } = bounds;
    let best = isMax ? -INF : INF;
    const children = this.position.candidates(this.width).map((cell) => {
      if (alpha >= beta) return this.skipped(cell, ply + 1);
      const child = this.reply(cell, ply + 1, depth - 1, { alpha, beta });
      best = isMax ? Math.max(best, child.value) : Math.min(best, child.value);
      if (isMax) alpha = Math.max(alpha, best);
      else beta = Math.min(beta, best);
      return child;
    });
    return { ...node(move, ply, children.length ? best : 0), children };
  }

  /** Is it the turn of the root player, who looks for the highest value? */
  private isMax(): boolean {
    return this.position.side === this.rootPlayer;
  }

  /** A node that is not looked into any further: its value is the static evaluation. */
  private leaf(move: number, ply: number): SearchedNode {
    this.evaluated++;
    const value = this.position.evaluate();
    return node(move, ply, this.isMax() ? value : -value);
  }

  /** A move that α–β had no need to look at. */
  private skipped(move: number, ply: number): TreeNode {
    this.pruned++;
    return { ...node(move, ply, null), pruned: true };
  }

  /** The node after playing `cell`: a win, or a tree of its own. */
  private reply(cell: number, ply: number, depth: number, bounds: Bounds): SearchedNode {
    const isMax = this.isMax();
    const player = this.position.side;
    this.position.make(cell);
    let child: SearchedNode;
    if (this.position.isWinAt(cell, player)) {
      this.evaluated++;
      child = { ...node(cell, ply, isMax ? WIN - ply : ply - WIN), win: true };
    } else {
      child = this.grow(cell, ply, depth, bounds);
    }
    this.position.unmake(cell);
    return child;
  }
}

/**
 * Build the top of the game tree from a position: `depth` plies, `width` moves
 * per node, searched with α–β. Leaves get Eval; moves that α–β never looked at
 * are kept in the tree and flagged as pruned so the view can show them.
 */
export function buildTree(board: Board, turn: Player, width: number, depth = 2): SubTree {
  return new TreeBuilder(new Position(board, turn), width).build(depth);
}

/** Eval feature counts for both colors, for the explanation widgets. */
export function evalBreakdown(board: Board, turn: Player) {
  const position = new Position(board, turn);
  return {
    black: position.features(BLACK),
    white: position.features(WHITE),
    score: position.evaluate(),
    candidates: position.nearbyEmpty(),
  };
}
