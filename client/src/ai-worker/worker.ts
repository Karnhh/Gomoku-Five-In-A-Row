// Web Worker wrapper: the search runs here so the page never freezes.
import { search } from '@gomoku/ai/game-playing';
import { searchMulti } from '@gomoku/ai/multiplayer';
import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';
import type { Player } from '@gomoku/shared/rules';

/**
 * `players` above 2 runs the paranoid search for 3–8 players; `turn` is then 1..players,
 * and `out` lists players who left an online game (they take no more turns).
 */
export interface EngineRequest {
  id: number;
  board: number[];
  turn: number;
  players: number;
  out: number[];
  options: Partial<SearchOptions>;
}
/** A result for request `id`: after each finished depth, then once more with `done` set. */
export interface EngineReply {
  id: number;
  done: boolean;
  result: SearchResult;
}

const ctx = self as unknown as {
  postMessage(msg: EngineReply): void;
  onmessage: ((e: MessageEvent<EngineRequest>) => void) | null;
};

ctx.onmessage = (e) => {
  const { id, board, turn, players, out, options } = e.data;
  const progress = (r: SearchResult) => ctx.postMessage({ id, done: false, result: r });
  const result =
    players > 2
      ? searchMulti(board, players, turn, options, progress, out)
      : search(board, turn as Player, options, progress);
  ctx.postMessage({ id, done: true, result });
};
