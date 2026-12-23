// What gets logged for later analysis:
//   events: one document per thing that happened, in order (every stone placed is one)
//   gamesV2: one summary per finished game (legacy rooms still write to games)
// These records omit raw IP addresses, tokens and user agents.

import { CELLS, cellLabel } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import type { AdviceInfo } from '@gomoku/shared/room';
import { turnOf } from './game.ts';
import type { Reason, Room } from './game.ts';
import type { MultiRoom } from './multigame.ts';

/**
 * Where a record was made, so data from previews and local runs can be told apart
 * from the real site: Vercel sets VERCEL_ENV to production (the main branch),
 * preview (any other branch) or development (vercel dev); anything else, such
 * as npm run dev, is 'local'.
 */
export type DeployEnv = 'production' | 'preview' | 'development' | 'local';

/** The DeployEnv of this process, from VERCEL_ENV. */
export function deployEnv(env: NodeJS.ProcessEnv = process.env): DeployEnv {
  const v = env.VERCEL_ENV;
  return v === 'production' || v === 'preview' || v === 'development' ? v : 'local';
}

/** Kinds of event. Most are something a player did; 'timeout', 'skip' and 'finish' are the server's. */
export type EventType =
  | 'create'
  | 'join'
  | 'start'
  | 'move'
  | 'undo_request'
  | 'undo_accept'
  | 'undo_decline'
  | 'undo_cancel'
  | 'pause_request'
  | 'pause_accept'
  | 'pause_decline'
  | 'pause_cancel'
  | 'resign'
  | 'timeout'
  | 'rematch_request'
  | 'rematch_start'
  | 'finish'
  // 3–8 player rooms only
  | 'leave'
  | 'skip'
  | 'new_game';

/** One thing that happened in a room (one document in the `events` collection). */
export interface LogEvent {
  type: EventType;
  /** room code */
  code: string;
  roomId?: string;
  /** game number inside the room (a rematch starts the next one) */
  game: number;
  /** when it happened */
  at: Date;
  /**
   * color of the player who acted, or whose turn was passed ('skip'); in a 3–8 player
   * room their seat, 1–8; null when the server acted ('finish', a full room starting by itself)
   */
  color: number | null;
  /** 'multi' for a 3–8 player room; missing for two-player rooms */
  mode?: 'multi';
  /** number of players in a 3–8 player room */
  players?: number;
  /** number of stones on the board after this event */
  ply?: number;
  /** the cell played ('move') */
  cell?: number;
  /** the cell as a board label such as "H8" */
  label?: string;
  /** how long the player thought before this move */
  thinkMs?: number;
  /** ms left for [black, white] or indexed by seat in multiplayer */
  clock?: number[];
  /** what the player's advisor was showing when they moved (reported by the client) */
  advice?: AdviceInfo;
  /** advice.best as a board label, for reading the log without decoding cell numbers */
  adviceBest?: string | null;
  /** thinking time per player chosen for the room ('create') */
  minutes?: number;
  /** who was chosen to move first ('create') */
  first?: string;
  /** length of the time-out asked for (pause_* events) */
  seconds?: number;
  /** 'finish': see GameRecord.winner */
  winner?: number;
  /** 'finish': see GameRecord.reason */
  reason?: Reason | 'last';
  /**
   * where it was recorded; added when written to MongoDB, and missing on records
   * made before this field existed (which all came from the real site)
   */
  env?: DeployEnv;
}

/** Summary of one finished game. */
export interface GameRecord {
  /** room code */
  code: string;
  roomId?: string;
  /** game number inside the room */
  game: number;
  /** thinking time per player in minutes; 0 = no clock */
  minutes: number;
  /** cells in the order played */
  moves: number[];
  /** the same moves as board labels such as "H8" */
  labels: string[];
  /** number of moves played */
  plies: number;
  /** color (two players) or seat (3–8 players); 0 = draw */
  winner: number;
  /** 'last' (3–8 players): everyone else left */
  reason: Reason | 'last';
  /** 'multi' for a 3–8 player game; missing for two players */
  mode?: 'multi';
  /** number of players in a 3–8 player game */
  players?: number;
  /** seat that placed each move (3–8 players) */
  by?: number[];
  /** when the first move could be played; null if unknown */
  startedAt: Date | null;
  endedAt: Date;
  /** endedAt − startedAt in ms; null if the start is unknown */
  durationMs: number | null;
  /** where it was recorded; see LogEvent.env */
  env?: DeployEnv;
}

const int = (v: unknown, lo: number, hi: number): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : null;

/** The advice block comes from the browser, so keep only well-formed values. */
export function sanitizeAdvice(raw: unknown): AdviceInfo {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const on = r.on === true;
  if (!on)
    return {
      on: false,
      timeMs: null,
      rank: null,
      shown: null,
      depth: null,
      best: null,
      score: null,
      changes: null,
      stops: null,
      done: null,
    };
  return {
    on: true,
    timeMs: int(r.timeMs, 1, 600_000),
    rank: int(r.rank, 1, 50),
    shown: int(r.shown, 0, 50),
    depth: int(r.depth, 0, 99),
    best: int(r.best, 0, CELLS - 1),
    score: typeof r.score === 'number' && Number.isFinite(r.score) ? Math.round(r.score) : null,
    changes: int(r.changes, 0, 999),
    stops: int(r.stops, 0, 999),
    done: typeof r.done === 'boolean' ? r.done : null,
  };
}

/** The fields every two-player event has. */
const base = (room: Room, type: EventType, color: Player | null, now: number): LogEvent => ({
  type,
  code: room.code,
  roomId: room.roomId,
  game: room.game,
  at: new Date(now),
  color,
});

/** A two-player room was created. */
export const createEvent = (room: Room, color: Player, first: string, now: number): LogEvent => ({
  ...base(room, 'create', color, now),
  minutes: room.minutes,
  first,
});

/** The second player took their seat. The final confirmation is logged separately. */
export const joinEvent = (room: Room, color: Player, now: number): LogEvent => base(room, 'join', color, now);

/** What a 'move' event adds: the point, the time taken and what the advisor was showing. */
export const moveDetails = (turnStartedAt: number | null, cell: number, advice: AdviceInfo, now: number) => ({
  cell,
  label: cellLabel(cell),
  thinkMs: turnStartedAt === null ? 0 : now - turnStartedAt,
  advice,
  adviceBest: advice.best === null ? null : cellLabel(advice.best),
});

/** A stone was placed. */
export function moveEvent(
  before: Room,
  after: Room,
  color: Player,
  cell: number,
  advice: AdviceInfo,
  now: number,
): LogEvent {
  return {
    ...base(after, 'move', color, now),
    ply: after.moves.length,
    clock: after.clock,
    ...moveDetails(before.turnStartedAt, cell, advice, now),
  };
}

/** Any other player action (resign, undo_*, pause_*, rematch_*), with the number of stones on the board. */
export const simpleEvent = (room: Room, type: EventType, color: Player, now: number): LogEvent => ({
  ...base(room, type, color, now),
  ply: room.moves.length,
});

/** The summary of a game that has just ended, or null if this change did not end one. Both kinds of room use it. */
export function gameSummary(
  before: Pick<Room | MultiRoom, 'status'>,
  after: Room | MultiRoom,
  now: number,
): GameRecord | null {
  const { code, roomId, game, minutes = 0, moves, winner, reason, startedAt = null } = after;
  if (before.status === 'finished' || after.status !== 'finished' || winner === null || reason === null) return null;
  return {
    code,
    roomId,
    game,
    minutes,
    moves,
    labels: moves.map(cellLabel),
    plies: moves.length,
    winner,
    reason,
    startedAt: startedAt === null ? null : new Date(startedAt),
    endedAt: new Date(now),
    durationMs: startedAt === null ? null : now - startedAt,
  };
}

/** When a game has just ended: the 'finish' event and the game summary. */
export function finishRecords(before: Room, after: Room, now: number): { event: LogEvent; game: GameRecord } | null {
  const game = gameSummary(before, after, now);
  if (!game) return null;
  const { plies: ply, winner, reason } = game;
  return { event: { ...base(after, 'finish', null, now), ply, winner, reason, clock: after.clock }, game };
}

/** The player to move ran out of time. */
export const timeoutEvent = (before: Room, now: number): LogEvent =>
  simpleEvent(before, 'timeout', turnOf(before), now);
