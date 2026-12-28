import { boardFromSeats, nextActiveSeat, outcomeAfter } from '@gomoku/shared/multi';
import type { MultiOutcome } from '@gomoku/shared/multi';
import { isValidMove } from '@gomoku/shared/rules';
import { MINUTE_MS, timeLeft } from '@gomoku/shared/time';
import { lastOf } from '@gomoku/shared/lists';

type Result = { winner: number; reason: 'five' | 'draw' | 'time'; line?: number[] };

export interface MultiplayerGame {
  readonly players: number;
  readonly moves: readonly number[];
  readonly by: readonly number[];
  readonly turn: number;
  readonly turnStartedAt: number;
  readonly clock: readonly number[] | null;
  readonly out: readonly number[];
  readonly result: Result | null;
}

export function startMultiplayerGame(players: number, minutes: number, now: number): MultiplayerGame {
  return {
    players,
    moves: [],
    by: [],
    turn: 1,
    turnStartedAt: now,
    clock: minutes > 0 ? [0, ...Array<number>(players).fill(minutes * MINUTE_MS)] : null,
    out: [],
    result: null,
  };
}

export function multiplayerClock(game: MultiplayerGame, now: number): MultiplayerGame['clock'] {
  if (!game.clock || game.result) return game.clock;
  return game.clock.map((ms, seat) => (seat === game.turn ? timeLeft(ms, game.turnStartedAt, now) : ms));
}

export function expireMultiplayerTurn(game: MultiplayerGame, now: number): MultiplayerGame {
  const clock = multiplayerClock(game, now);
  if (game.result || clock?.[game.turn] !== 0) return game;
  const out = [...game.out, game.turn];
  const turn = nextActiveSeat(game.turn, game.players, out);
  const next = { ...game, clock, out, turnStartedAt: now };
  return out.length === game.players - 1 ? { ...next, result: { winner: turn, reason: 'time' } } : { ...next, turn };
}

function resultOf(outcome: MultiOutcome): Result | null {
  if (!outcome) return null;
  if (outcome.kind === 'draw') return { winner: 0, reason: 'draw' };
  return { winner: outcome.winner, reason: 'five', line: outcome.line };
}

/** A stone on a point, meant for the turn the player was looking at. */
interface Placement {
  cell: number;
  expectedTurn: number;
}

export function placeMultiplayerMove(
  game: MultiplayerGame,
  { cell, expectedTurn }: Placement,
  now: number,
): MultiplayerGame {
  if (game.result) return game;
  const settled = expireMultiplayerTurn(game, now);
  if (settled !== game || game.turn !== expectedTurn) return settled;
  const board = boardFromSeats(game.moves, game.by);
  if (!isValidMove(board, cell)) return game;
  board[cell] = game.turn;
  const result = resultOf(outcomeAfter(board, cell));
  return {
    ...game,
    clock: multiplayerClock(game, now),
    turnStartedAt: now,
    turn: result ? game.turn : nextActiveSeat(game.turn, game.players, game.out),
    moves: [...game.moves, cell],
    by: [...game.by, game.turn],
    result,
  };
}

/** Whose move can be taken back: the last one, unless that player is out or time has decided the game. */
function undoSeat(game: MultiplayerGame): number | undefined {
  const previous = lastOf(game.by);
  return previous === undefined || game.out.includes(previous) || game.result?.reason === 'time' ? undefined : previous;
}

export const canUndoMultiplayerMove = (game: MultiplayerGame): boolean => undoSeat(game) !== undefined;

export function undoMultiplayerMove(game: MultiplayerGame, now: number): MultiplayerGame {
  const settled = expireMultiplayerTurn(game, now);
  if (settled !== game) return settled;
  const turn = undoSeat(game);
  if (turn === undefined) return game;
  return {
    ...game,
    moves: game.moves.slice(0, -1),
    by: game.by.slice(0, -1),
    clock: multiplayerClock(game, now),
    turnStartedAt: now,
    turn,
    result: null,
  };
}
