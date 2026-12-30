// What the page and the engine's worker say to each other.
import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';
import type { Board } from '@gomoku/shared/rules';

/** A position to search. More than two players use the 3–8 player engine. */
export interface Question {
  board: Board;
  /** player to move */
  turn: number;
  /** 2 if missing */
  players?: number;
  /** players who left the game */
  out?: readonly number[];
}

/** Search request sent from the browser thread. Board and seats are copied across the boundary. */
export interface EngineRequest {
  id: number;
  question: Question;
  options: Partial<SearchOptions>;
}

/** Each finished depth is sent as progress, followed by one final reply. */
export interface EngineReply {
  id: number;
  done: boolean;
  result: SearchResult;
}
