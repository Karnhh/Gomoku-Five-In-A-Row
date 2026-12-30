// How strong the bot plays: every bot thinks alike, and an easier one often plays a weaker move that it has found.

/** From the weakest to the strongest. */
export const BOT_DIFFICULTIES = ['veryEasy', 'easy', 'medium', 'hard', 'veryHard'] as const;
export type BotDifficulty = (typeof BOT_DIFFICULTIES)[number];

/** How often, in percent, a bot plays its best move, its second best and so on. */
const RANK_WEIGHTS: Readonly<Record<BotDifficulty, readonly number[]>> = {
  veryEasy: [20, 20, 20, 20, 20],
  easy: [35, 25, 15, 15, 10],
  medium: [60, 20, 10, 10, 0],
  hard: [90, 7, 3, 0, 0],
  veryHard: [100, 0, 0, 0, 0],
};

/** Draw from the ranked moves using only the weights of the ranks that exist. Null if there is no move. */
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
  return moves[0]?.cell ?? null; // a ticket can be rounded up to the very end
}
