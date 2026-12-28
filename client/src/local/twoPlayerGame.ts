import {
  BLACK,
  WHITE,
  boardFromMoves,
  isFull,
  isValidMove,
  other,
  playerAfter,
  winningLine,
} from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';
import { MINUTE_MS, timeLeft } from '@gomoku/shared/time';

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

/** What is chosen before a game; `minutes` is each player's thinking time, 0 = no clock. */
type TwoPlayerSetup = Pick<TwoPlayerGame, 'bot' | 'blackIs'> & { minutes: number };

export function startTwoPlayerGame({ bot, blackIs, minutes }: TwoPlayerSetup, now: number): TwoPlayerGame {
  const ms = minutes * MINUTE_MS;
  return { bot, blackIs, moves: [], clock: ms > 0 ? [ms, ms] : null, turnStartedAt: now, result: null };
}

export const twoPlayerTurn = (game: TwoPlayerGame): Player => playerAfter(game.moves.length);

/** Which player (0 or 1) holds a color. */
export function holderOf({ blackIs }: TwoPlayerGame, color: Player): 0 | 1 {
  if (color === BLACK) return blackIs;
  return blackIs === 0 ? 1 : 0;
}

const botColor = (game: TwoPlayerGame): Player => (game.blackIs === 1 ? BLACK : WHITE);

export const isBotTurn = (game: TwoPlayerGame): boolean => game.bot && twoPlayerTurn(game) === botColor(game);

export function twoPlayerClock(game: TwoPlayerGame, now: number): TwoPlayerGame['clock'] {
  if (!game.clock || game.result) return game.clock;
  const [black, white] = game.clock;
  const left = (ms: number) => timeLeft(ms, game.turnStartedAt, now);
  return twoPlayerTurn(game) === BLACK ? [left(black), white] : [black, left(white)];
}

export function expireTwoPlayerTurn(game: TwoPlayerGame, now: number): TwoPlayerGame {
  const turn = twoPlayerTurn(game);
  const clock = twoPlayerClock(game, now);
  return !game.result && clock?.[turn - 1] === 0
    ? { ...game, clock, result: { winner: other(turn), reason: 'time' } }
    : game;
}

/** What the stone just placed on `cell` did: made five, filled the board, or neither. */
function resultOf(board: Board, cell: number, mover: Player): Result | null {
  const line = winningLine(board, cell);
  if (line) return { winner: mover, reason: 'five', line };
  return isFull(board) ? { winner: 0, reason: 'draw' } : null;
}

/** A stone on a point, meant for the position the player or the bot was looking at. */
interface Placement {
  cell: number;
  expectedMoves: TwoPlayerGame['moves'];
}

export function placeTwoPlayerMove(
  game: TwoPlayerGame,
  { cell, expectedMoves }: Placement,
  now: number,
): TwoPlayerGame {
  if (game.result || game.moves !== expectedMoves) return game;
  const settled = expireTwoPlayerTurn(game, now);
  if (settled !== game) return settled;
  const board = boardFromMoves(game.moves);
  if (!isValidMove(board, cell)) return game;
  const mover = twoPlayerTurn(game);
  board[cell] = mover;
  return {
    ...game,
    moves: [...game.moves, cell],
    clock: twoPlayerClock(game, now),
    turnStartedAt: now,
    result: resultOf(board, cell, mover),
  };
}

/** How many moves stay after a take-back, or -1 if there is none. Against the bot its answer goes as well. */
function movesAfterUndo(game: TwoPlayerGame): number {
  const last = game.moves.length - 1;
  if (last < 0 || game.result?.reason === 'time' || game.result?.reason === 'resign') return -1;
  const botMovedLast = game.bot && playerAfter(last) === botColor(game);
  return botMovedLast ? last - 1 : last;
}

export const canUndoTwoPlayerMove = (game: TwoPlayerGame): boolean => movesAfterUndo(game) >= 0;

export function undoTwoPlayerMove(game: TwoPlayerGame, now: number): TwoPlayerGame {
  const settled = expireTwoPlayerTurn(game, now);
  if (settled !== game) return settled;
  const kept = movesAfterUndo(game);
  if (kept < 0) return game;
  return {
    ...game,
    moves: game.moves.slice(0, kept),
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
