import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RootMove, SearchResult } from '@gomoku/ai/game-playing';
import { EngineClient, MAX_DEPTH } from '../ai-worker/client.ts';
import type { EngineOutcome } from '../ai-worker/client.ts';
import type { Question } from '../ai-worker/protocol.ts';
import type { HeatCell } from './Board.tsx';

/** Current-position result and controls shared by gameplay and Analyze. */
export interface Advice {
  result: SearchResult | null;
  thinking: boolean;
  complete: boolean;
  failed: boolean;
  runId: number;
  heat: HeatCell[] | undefined;
  stop: () => void;
  retry: () => void;
}

/** When to search and for how long. */
interface Thinking {
  active: boolean;
  timeMs: number;
}

interface SearchPosition extends Question, Thinking {
  revision: number;
}

interface Session {
  position: SearchPosition;
  phase: 'thinking' | EngineOutcome['status'];
  result: SearchResult | null;
  runId: number;
}

/** The best moves as colors on the board: 1 for the best score found, 0 for the worst. */
function heatOf(moves: readonly RootMove[]): HeatCell[] {
  const scores = moves.map((m) => m.score);
  const hi = Math.max(...scores);
  const lo = Math.min(...scores);
  return moves.map((m, i) => ({ cell: m.cell, rank: i + 1, t: hi === lo ? 1 : (m.score - lo) / (hi - lo) }));
}

/** A result belongs to one position and a single set of search options. */
export function useAdvice({ board, turn, players, out }: Question, { active, timeMs }: Thinking): Advice {
  const engine = useRef<EngineClient | null>(null);
  const nextRun = useRef(0);
  const [revision, setRevision] = useState(0);
  const [latest, setLatest] = useState<Session | null>(null);
  const position: SearchPosition = useMemo(
    () => ({ board, turn, players, out, active, timeMs, revision }),
    [board, turn, players, out, active, timeMs, revision],
  );

  useEffect(() => {
    if (!position.active) return;
    const { active: _active, revision: _revision, timeMs: limitMs, ...question } = position;
    const client = new EngineClient();
    engine.current = client;
    const runId = ++nextRun.current;
    let alive = true;
    setLatest({ position, phase: 'thinking', result: null, runId });

    function update(phase: Session['phase'], result?: SearchResult) {
      if (!alive) return;
      setLatest((session) =>
        session?.runId === runId ? { ...session, phase, result: result ?? session.result } : session,
      );
    }

    void client
      .run(question, { timeMs: limitMs, maxDepth: MAX_DEPTH }, (r) => update('thinking', r))
      .then((outcome) =>
        update(outcome.status, outcome.status === 'finished' && outcome.result.depth > 0 ? outcome.result : undefined),
      );

    return () => {
      alive = false;
      engine.current = null;
      client.cancel();
    };
  }, [position]);

  // A pending render with new inputs must not expose or apply a move calculated for the old board.
  const session = latest?.position === position ? latest : null;
  const result = session?.result ?? null;
  const heat = useMemo(() => (result?.moves.length ? heatOf(result.moves) : undefined), [result]);

  const stop = useCallback(() => engine.current?.cancel(), []);
  const retry = useCallback(() => setRevision((n) => n + 1), []);

  return {
    result,
    thinking: active && (!session || session.phase === 'thinking'),
    complete: session?.phase === 'finished',
    failed: session?.phase === 'failed',
    runId: session?.runId ?? 0,
    heat,
    stop,
    retry,
  };
}
