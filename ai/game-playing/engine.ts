// The two-player engine: what the rest of the project imports. Pure TypeScript with no DOM access, so it runs in a Web
// Worker and in node tests.
import type { Board, Player } from '@gomoku/shared/rules';
import { searchFrom } from './alphaBeta.ts';
import type { SearchOptions, SearchResult } from './deepening.ts';
import { Position } from './position.ts';

export { WIN, WIN_THRESHOLD } from './deepening.ts';
export type { RootMove, SearchOptions, SearchResult } from './deepening.ts';
export { EVAL_WEIGHTS } from './windows.ts';
export { buildTree, evalBreakdown } from './tree.ts';
export type { SubTree, TreeNode } from './tree.ts';

/** Best moves for `turn`; see searchFrom(). */
export const search = (
  board: Board,
  turn: Player,
  options: Partial<SearchOptions> = {},
  onDepth?: (result: SearchResult) => void,
): SearchResult => searchFrom(new Position(board, turn), options, onDepth);
