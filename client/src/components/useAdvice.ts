import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SearchResult } from '@gomoku/ai/game-playing';
import type { Board } from '@gomoku/shared/rules';
import { EngineClient, MAX_DEPTH } from '../ai-worker/client.ts';
import type { HeatCell } from './Board.tsx';

/** What useAdvice() returns. */
export interface Advice {
  /** the deepest finished result for the current position, or null */
  result: SearchResult | null;
  /** a search is running */
  thinking: boolean;
  /** the latest search ran its full time (false while thinking, and after Stop) */
  complete: boolean;
  /** goes up with every new search, so a page can tell results of different positions apart */
  runId: number;
  /** the top suggestions, ready for the board's heat layer */
  heat: HeatCell[] | undefined;
  /** end the current search early and keep its latest answer */
  stop: () => void;
}

const NOBODY: readonly number[] = [];

/**
 * Searches `board` for `turn` whenever `active` is true; cancels as soon as anything changes.
 * `players` above 2 uses the 3–8 player search, with `turn` from 1 to `players`; `out` lists
 * players who left an online game.
 */
export function useAdvice(
  board: Board,
  turn: number,
  active: boolean,
  timeMs: number,
  players = 2,
  out: readonly number[] = NOBODY,
): Advice {
  const engine = useRef<EngineClient | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [thinking, setThinking] = useState(false);
  const [complete, setComplete] = useState(false);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    engine.current ??= new EngineClient();
    const eng = engine.current;
    eng.cancel();
    setResult(null);
    setComplete(false);
    if (!active) {
      setThinking(false);
      return;
    }
    setThinking(true);
    setRunId((n) => n + 1);
    let alive = true;
    eng
      .run(
        board,
        turn,
        { timeMs, maxDepth: MAX_DEPTH },
        (r) => {
          if (alive) setResult(r);
        },
        players,
        out,
      )
      .then((r) => {
        if (alive) {
          if (r.depth > 0) setResult(r);
          setThinking(false);
          setComplete(true);
        }
      });
    return () => {
      alive = false;
    };
  }, [board, turn, active, timeMs, players, out]);
  useEffect(() => () => engine.current?.cancel(), []);

  const heat = useMemo(() => {
    if (!result || !active || result.moves.length === 0) return undefined;
    const scores = result.moves.map((m) => m.score);
    const hi = Math.max(...scores);
    const lo = Math.min(...scores);
    return result.moves.map((m, i) => ({ cell: m.cell, rank: i + 1, t: hi === lo ? 1 : (m.score - lo) / (hi - lo) }));
  }, [result, active]);

  const stop = useCallback(() => {
    engine.current?.cancel();
    setThinking(false);
  }, []);

  return { result, thinking, complete, runId, heat, stop };
}
