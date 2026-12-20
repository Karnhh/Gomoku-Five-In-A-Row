export const BOT_DIFFICULTIES = ['veryEasy', 'easy', 'medium', 'hard', 'veryHard'] as const;
export type BotDifficulty = (typeof BOT_DIFFICULTIES)[number];

const RANK_WEIGHTS: Record<BotDifficulty, readonly [number, number, number, number, number]> = {
  veryEasy: [20, 20, 20, 20, 20],
  easy: [35, 25, 15, 15, 10],
  medium: [60, 20, 10, 10, 0],
  hard: [90, 7, 3, 0, 0],
  veryHard: [100, 0, 0, 0, 0],
};

/** Draw from the ranked moves using only the weights of the ranks that exist. */
export function chooseBotMove(
  moves: readonly { cell: number }[],
  difficulty: BotDifficulty,
  random = Math.random,
): number | null {
  const weights = RANK_WEIGHTS[difficulty].slice(0, moves.length);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let ticket = random() * total;
  for (let rank = 0; rank < weights.length; rank++) {
    ticket -= weights[rank];
    if (ticket < 0) return moves[rank].cell;
  }
  return null;
}
