import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';

/** Search request sent from the browser thread. Board and seats are copied across the boundary. */
export interface EngineRequest {
  id: number;
  board: number[];
  turn: number;
  players: number;
  out: number[];
  options: Partial<SearchOptions>;
}

/** Each finished depth is sent as progress, followed by one final reply. */
export interface EngineReply {
  id: number;
  done: boolean;
  result: SearchResult;
}
