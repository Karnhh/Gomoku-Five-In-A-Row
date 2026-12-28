// What gets logged for later analysis:
//   events: one document per thing that happened, in order (every stone placed is one)
//   gamesV2: one summary per finished game (legacy rooms still write to games)
// These records omit raw IP addresses, tokens and user agents.

import { isWholeBetween } from '@gomoku/shared/check';
import { CELLS, cellLabel } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import type { MultiReason } from '@gomoku/shared/multiroom';
import type { AdviceInfo, First, Reason } from '@gomoku/shared/room';
import type { DeployEnv } from './deployment.ts';
import { turnOf } from './game.ts';
import type { RequestAction, Room } from './game.ts';
import type { MultiRoom } from './multigame.ts';
import type { Act, Change } from './roomResult.ts';

/** Kinds of event. Most are something a player did; 'timeout', 'skip' and 'finish' are the server's. */
export type EventType =
  | 'create'
  | 'join'
  | 'start'
  | 'move'
  | `undo_${RequestAction}`
  | `pause_${RequestAction}`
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
  first?: First;
  /** length of the time-out asked for (pause_* events) */
  seconds?: number;
  /** 'finish': see GameRecord.winner */
  winner?: number;
  /** 'finish': see GameRecord.reason */
  reason?: Reason | MultiReason;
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
  reason: Reason | MultiReason;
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

const NO_ADVICE: AdviceInfo = {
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

/** Far more than the site ever sends; anything beyond is not from the site. */
const ADVICE_BOUNDS = {
  timeMs: [1, 600_000],
  rank: [1, 50],
  shown: [0, 50],
  depth: [0, 99],
  best: [0, CELLS - 1],
  changes: [0, 999],
  stops: [0, 999],
} as const;

/** The advice block comes from the browser, so keep only well-formed values. */
export function sanitizeAdvice(raw: unknown): AdviceInfo {
  const sent = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (sent.on !== true) return NO_ADVICE;
  const within = (field: keyof typeof ADVICE_BOUNDS) => {
    const value = sent[field];
    const [lowest, highest] = ADVICE_BOUNDS[field];
    return isWholeBetween(value, lowest, highest) ? value : null;
  };
  return {
    on: true,
    timeMs: within('timeMs'),
    rank: within('rank'),
    shown: within('shown'),
    depth: within('depth'),
    best: within('best'),
    score: typeof sent.score === 'number' && Number.isFinite(sent.score) ? Math.round(sent.score) : null,
    changes: within('changes'),
    stops: within('stops'),
    done: typeof sent.done === 'boolean' ? sent.done : null,
  };
}

/** Who caused an event, and when; nobody if the server did. */
export type Cause = Act<number | null>;

/** The fields every event has, in either kind of room. */
export const baseEvent = (room: Room | MultiRoom, type: EventType, { seat, now }: Cause): LogEvent => ({
  type,
  code: room.code,
  roomId: room.roomId,
  game: room.game,
  at: new Date(now),
  color: seat,
});

/** A two-player room was created. */
export const createEvent = (room: Room, first: First, act: Act<Player>): LogEvent => ({
  ...baseEvent(room, 'create', act),
  minutes: room.minutes,
  first,
});

/** The second player took their seat. The final confirmation is logged separately. */
export const joinEvent = (room: Room, act: Act<Player>): LogEvent => baseEvent(room, 'join', act);

/** What a 'move' event adds: the point, the time taken and what the advisor was showing. */
export function moveDetails(
  { before, after }: Change<Room> | Change<MultiRoom>,
  advice: AdviceInfo,
  now: number,
): Partial<LogEvent> {
  const cell = after.moves[after.moves.length - 1];
  return {
    cell,
    label: cellLabel(cell),
    thinkMs: before.turnStartedAt === null ? 0 : now - before.turnStartedAt,
    advice,
    adviceBest: advice.best === null ? null : cellLabel(advice.best),
    clock: after.clock,
  };
}

/** A player action (resign, undo_*, pause_*, rematch_*), with the number of stones on the board. */
export const simpleEvent = (room: Room, type: EventType, cause: Cause): LogEvent => ({
  ...baseEvent(room, type, cause),
  ply: room.moves.length,
});

/** A stone was placed. */
export const moveEvent = (change: Change<Room>, act: Act<Player>, advice: AdviceInfo): LogEvent => ({
  ...simpleEvent(change.after, 'move', act),
  ...moveDetails(change, advice, act.now),
});

/** The player to move ran out of time. */
export const timeoutEvent = (before: Room, now: number): LogEvent =>
  simpleEvent(before, 'timeout', { seat: turnOf(before), now });

/** What is written when a game has just ended. */
export interface Finish {
  event: LogEvent;
  game: GameRecord;
}

/** The summary of a game that has just ended, or null if this change did not end one. Both kinds of room use it. */
export function gameSummary({ before, after }: Change<Room | MultiRoom>, now: number): GameRecord | null {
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
export function finishRecords(change: Change<Room>, now: number): Finish | null {
  const game = gameSummary(change, now);
  if (!game) return null;
  const { winner, reason } = game;
  const event = simpleEvent(change.after, 'finish', { seat: null, now });
  return { event: { ...event, winner, reason, clock: change.after.clock }, game };
}
