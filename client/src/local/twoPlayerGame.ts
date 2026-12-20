import { boardFromMoves, isFull, isValidMove, other, winningLine } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';

interface Result {
  winner: Player | 0;
  reason: 'five' | 'time' | 'resign' | 'draw';
  line?: number[];
}

export interface TwoPlayerGame {
  readonly bot: boolean;
  /** Which player (0 or 1) holds black. The bot is player 1 in this zero-based numbering. */
  readonly blackIs: 0 | 1;
  readonly moves: readonly number[];
  /** Banked ms at the start of the current turn, in [black, white] order. */
  readonly clock: readonly [number, number] | null;
  readonly turnStartedAt: number;
  readonly result: Result | null;
}

export function startTwoPlayerGame(bot: boolean, blackIs: 0 | 1, minutes: number, now: number): TwoPlayerGame {
  const ms = minutes * 60_000;
  return { bot, blackIs, moves: [], clock: ms > 0 ? [ms, ms] : null, turnStartedAt: now, result: null };
}

export const twoPlayerTurn = (game: TwoPlayerGame): Player => (game.moves.length % 2 === 0 ? 1 : 2);

const botColor = (game: TwoPlayerGame): Player => (game.blackIs === 1 ? 1 : 2);

export const isBotTurn = (game: TwoPlayerGame): boolean => game.bot && twoPlayerTurn(game) === botColor(game);

export function twoPlayerClock(game: TwoPlayerGame, now: number): TwoPlayerGame['clock'] {
  if (!game.clock || game.result) return game.clock;
  const clock: [number, number] = [...game.clock];
  const index = twoPlayerTurn(game) - 1;
  clock[index] = Math.max(0, clock[index] - Math.max(0, now - game.turnStartedAt));
  return clock;
}

export function expireTwoPlayerTurn(game: TwoPlayerGame, now: number): TwoPlayerGame {
  const turn = twoPlayerTurn(game);
  const clock = twoPlayerClock(game, now);
  return !game.result && clock?.[turn - 1] === 0
    ? { ...game, clock, result: { winner: other(turn), reason: 'time' } }
    : game;
}

export function placeTwoPlayerMove(
  game: TwoPlayerGame,
  cell: number,
  expectedMoves: TwoPlayerGame['moves'],
  now: number,
): TwoPlayerGame {
  if (game.result || game.moves !== expectedMoves) return game;
  const settled = expireTwoPlayerTurn(game, now);
  if (settled !== game) return settled;
  const board = boardFromMoves(game.moves);
  if (!isValidMove(board, cell)) return game;
  const mover = twoPlayerTurn(game);
  board[cell] = mover;
  const line = winningLine(board, cell);
  const result: Result | null = line
    ? { winner: mover, reason: 'five', line }
    : isFull(board)
      ? { winner: 0, reason: 'draw' }
      : null;
  return {
    ...game,
    moves: [...game.moves, cell],
    clock: twoPlayerClock(game, now),
    turnStartedAt: now,
    result,
  };
}

function undoIndex(game: TwoPlayerGame): number {
  const last = game.moves.length - 1;
  if (last < 0 || game.result?.reason === 'time' || game.result?.reason === 'resign') return -1;
  if (game.bot && last % 2 !== game.blackIs) return last - 1;
  return last;
}

export const canUndoTwoPlayerMove = (game: TwoPlayerGame): boolean => undoIndex(game) >= 0;

export function undoTwoPlayerMove(game: TwoPlayerGame, now: number): TwoPlayerGame {
  const settled = expireTwoPlayerTurn(game, now);
  if (settled !== game) return settled;
  const index = undoIndex(game);
  return index < 0
    ? game
    : {
        ...game,
        moves: game.moves.slice(0, index),
        clock: twoPlayerClock(game, now),
        turnStartedAt: now,
        result: null,
      };
}

export function resignTwoPlayerGame(game: TwoPlayerGame, now: number): TwoPlayerGame {
  if (game.result) return game;
  const settled = expireTwoPlayerTurn(game, now);
  if (settled !== game) return settled;
  const winner = game.bot ? botColor(game) : other(twoPlayerTurn(game));
  return { ...game, clock: twoPlayerClock(game, now), result: { winner, reason: 'resign' } };
}
