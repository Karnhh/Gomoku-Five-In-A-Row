// What the page of a room has to know about its kind.
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { RoomView } from '@gomoku/shared/room';
import { twoPlayerApi } from './api.ts';
import { multiApi } from './multiApi.ts';
import type { PacedRoom } from './pollPace.ts';
import type { Seat } from './roomApi.ts';

/** Where the pages of a kind of room are, followed by the code. */
export type RoomPath = '/room/' | '/multi/';

/** What differs between the two. */
export interface RoomKind<View extends PacedRoom> {
  /** the page where such a room is made */
  lobby: '/play' | '/multi';
  join: (seat: Seat) => Promise<{ token: string } | { spectator: true }>;
  read: (code: string, token: string | null) => Promise<View>;
  /** Codes are shared, so a code that is not found may belong to the other kind. */
  other: { path: RoomPath; read: (code: string, token: null) => Promise<unknown> };
  /** Does something count down on the page between two answers? */
  isTimed: (room: View) => boolean;
}

/** A room for two. */
export const TWO_PLAYER_ROOM: RoomKind<RoomView> = {
  lobby: '/play',
  join: (seat) => twoPlayerApi.join(seat),
  read: (code, token) => twoPlayerApi.read(code, token),
  other: { path: '/multi/', read: (code, token) => multiApi.read(code, token) },
  // a time-out counts down too, even in a game without clocks
  isTimed: ({ minutes, pause }) => minutes > 0 || pause !== null,
};

/** A room for three to eight. */
export const MULTI_ROOM: RoomKind<MultiRoomView> = {
  lobby: '/multi',
  join: (seat) => multiApi.join(seat),
  read: (code, token) => multiApi.read(code, token),
  other: { path: '/room/', read: (code, token) => twoPlayerApi.read(code, token) },
  isTimed: ({ clock }) => Boolean(clock),
};
