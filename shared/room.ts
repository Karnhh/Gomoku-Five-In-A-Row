// Types of the two-player room API (/api/rooms), shared by the server (which
// produces them) and the client (which renders them).
import type { Player } from './rules.ts';
import { SECOND_MS } from './time.ts';

/** Letters and digits of room codes: no 0/O or 1/I, which are easy to confuse when read aloud. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Characters in a room code. */
export const ROOM_CODE_LENGTH = 5;
const ROOM_CODE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);
/** True if a text can be a room code (two-player or 3–8 player; both kinds share one code space). */
export const isRoomCode = (text: string): boolean => ROOM_CODE.test(text);

// Both room APIs use the same machine-readable reasons. The English message stays for older clients.
export const ROOM_ERRORS = {
  notfound: { status: 404, body: { code: 'ROOM_NOT_FOUND', error: 'room not found' } },
  disabled: { status: 503, body: { code: 'ROOMS_DISABLED', error: 'online rooms are unavailable' } },
} as const;

/** The thinking times a room or a local game may have, in minutes per player; 0 = no clock. */
export const CLOCK_MINUTES = [0, 3, 5, 10] as const;
/** The thinking time of a room for two unless its creator chooses another. */
export const USUAL_MINUTES = 5;
/** True for one of those thinking times. */
export const isClockMinutes = (minutes: unknown): minutes is number =>
  CLOCK_MINUTES.some((option) => option === minutes);

/** The length of a time-out that a player may ask for, in seconds. */
export const PAUSE_SECONDS = { min: 5, max: 60 } as const;
/**
 * A player or spectator whose page asked for the room within this many ms counts as online. Hidden pages ask every 3 s
 * (client/src/online/pollPace.ts).
 */
export const ONLINE_WINDOW_MS = 6 * SECOND_MS;

const FIRST_MOVERS = ['me', 'opponent', 'random'] as const;
/** Who moves first, chosen by the player who creates the room. */
export type First = (typeof FIRST_MOVERS)[number];
/** True for one of those choices. */
export const isFirst = (choice: unknown): choice is First => FIRST_MOVERS.some((option) => option === choice);
/** Where a room is: waiting for players, in a game, or between games. */
export type Status = 'waiting' | 'playing' | 'finished';
/** How a game ended: five in a row, a clock ran out, a resignation, or a full board. */
export type Reason = 'five' | 'time' | 'resign' | 'draw';

/** What a client may see of a room: everything except the players' tokens. */
export interface RoomView {
  code: string;
  status: Status;
  /** your color, or null for a spectator */
  you: Player | null;
  /** cells in the order played; black always plays first */
  moves: number[];
  turn: Player;
  /** 0 = draw */
  winner: Player | 0 | null;
  reason: Reason | null;
  winLine: number[] | null;
  /** thinking time per player in minutes; 0 = no clock */
  minutes: number;
  /** ms left for [black, white] at the time of this response */
  clock: [number, number];
  /** color that asked to take back its last move */
  undoBy: Player | null;
  /** color that asked for another game */
  rematchBy: Player | null;
  /** Occupied seats [black, white], even when a player is offline. */
  joined: [boolean, boolean];
  /** Colors that explicitly confirmed while waiting for the first game. */
  ready: Player[];
  /** did each color poll recently: [black, white] */
  online: [boolean, boolean];
  /** a time-out that was asked for or is running; null otherwise */
  pause: PauseView | null;
  /** how many spectators are watching right now */
  spectators: number;
  /** number of the current game in this room, from 1; goes up with every rematch */
  game: number;
  /** goes up with every change, so the client can ignore replies older than what it has */
  version: number;
}

/**
 * A time-out. One player asks for a number of seconds; the other has a few
 * seconds to answer while play goes on. If they agree, both clocks stop and
 * the board is hidden until the time is up.
 */
export interface PauseView {
  /** color that asked */
  by: Player;
  /** length of the time-out that was asked for, in seconds */
  seconds: number;
  /** 'asked' = waiting for the opponent's answer; 'on' = the game is paused */
  state: 'asked' | 'on';
  /** ms until the request lapses ('asked') or the game resumes ('on') */
  msLeft: number;
}

/** Reply to creating a room: its code, and the creator's secret token and color. */
export interface CreateRoomReply {
  code: string;
  token: string;
  color: Player;
}
/** Reply to joining: a seat (secret token and color), or `spectator` when both seats are taken. */
export type JoinRoomReply = { token: string; color: Player } | { spectator: true };

/**
 * What a player's advisor was showing at the moment they placed a stone.
 * Sent with each move and stored in the log; the server cannot verify it.
 */
export interface AdviceInfo {
  /** was "show next-move advice" switched on */
  on: boolean;
  /** thinking time the player had chosen, in ms */
  timeMs: number | null;
  /** rank of the cell they played among the suggestions (1 = the top one); null if it was not suggested */
  rank: number | null;
  /** how many suggestions were on screen */
  shown: number | null;
  /** search depth the suggestions came from */
  depth: number | null;
  /** the top suggestion */
  best: number | null;
  /** engine score of the top suggestion */
  score: number | null;
  /** how many times the player changed the thinking time before this move */
  changes: number | null;
  /** how many times the player pressed "Stop" before this move */
  stops: number | null;
  /** had the latest search run its full time when the stone was placed */
  done: boolean | null;
}
