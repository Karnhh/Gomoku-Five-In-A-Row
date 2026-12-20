import { useEffect, useState } from 'react';
import type { Board, Player } from '@gomoku/shared/rules';
import { EngineClient, MAX_DEPTH } from '../ai-worker/client.ts';
import { chooseBotMove } from './botDifficulty.ts';
import type { BotDifficulty } from './botDifficulty.ts';

type Place = (cell: number, expectedMoves: readonly number[]) => void;

/** One bot search per position. The game checks that its answer still belongs to that position. */
export function useBotMove(
  board: Board,
  turn: Player,
  moves: readonly number[] | undefined,
  active: boolean,
  difficulty: BotDifficulty,
  place: Place,
) {
  const [failedPosition, setFailedPosition] = useState<readonly number[] | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!active || !moves) return;
    const engine = new EngineClient();
    let alive = true;
    void engine.run(board, turn, { timeMs: 1000, maxDepth: MAX_DEPTH }).then((outcome) => {
      if (!alive || outcome.status === 'cancelled') return;
      const cell = outcome.status === 'finished' ? chooseBotMove(outcome.result.moves, difficulty) : null;
      if (cell === null) setFailedPosition(moves);
      else place(cell, moves);
    });
    return () => {
      alive = false;
      engine.cancel();
    };
  }, [board, turn, moves, active, difficulty, place, revision]);

  return {
    failed: active && failedPosition === moves,
    retry: () => {
      setFailedPosition(null);
      setRevision((n) => n + 1);
    },
  };
}
