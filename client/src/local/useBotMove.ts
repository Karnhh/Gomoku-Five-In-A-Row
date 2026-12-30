// The moves of the bot.
import { useEffect, useState } from 'react';
import type { Board, Player } from '@gomoku/shared/rules';
import { EngineClient, MAX_DEPTH } from '../ai-worker/client.ts';
import { chooseBotMove } from './botDifficulty.ts';
import type { BotDifficulty } from './botDifficulty.ts';

/** Every bot thinks for as long as this; an easier one then plays a weaker move (botDifficulty.ts). */
const BOT_THINKS_MS = 1000;

type Moves = readonly number[];

/** The game the bot looks at: `moves` tells one position from another. */
interface BotGame {
  board: Board;
  turn: Player;
  moves: Moves | undefined;
}

interface Bot {
  /** it is the bot's turn */
  active: boolean;
  difficulty: BotDifficulty;
  place: (cell: number, expectedMoves: Moves) => void;
}

/** One bot search per position. The game checks that its answer still belongs to that position. */
export function useBotMove({ board, turn, moves }: BotGame, { active, difficulty, place }: Bot) {
  const [failedPosition, setFailedPosition] = useState<Moves | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!active || !moves) return;
    const engine = new EngineClient();
    let alive = true;
    void engine.run({ board, turn }, { timeMs: BOT_THINKS_MS, maxDepth: MAX_DEPTH }).then((outcome) => {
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
      setRevision((count) => count + 1);
    },
  };
}
