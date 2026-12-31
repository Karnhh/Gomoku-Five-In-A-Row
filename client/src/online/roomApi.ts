// The requests to the server about a room.
import type { Guard } from '../guards.ts';
import { readRoomReply, sendRoomAction } from './roomTransport.ts';
import type { RoomAction } from './roomTransport.ts';

/** Which room, and the key that proves the seat in it. */
export interface Seat {
  code: string;
  token: string;
}

/** A player who does something in a room. */
export interface Actor extends Seat {
  /** the version of the room on their screen: the server refuses what was meant for an older game, turn or question */
  version?: number;
}

/** The requests that both kinds of room answer, each under its own address. */
export class RoomApi<View, Joined> {
  private readonly path: string;
  private readonly isView: Guard<View>;
  private readonly isJoined: Guard<Joined>;

  constructor(path: '/rooms' | '/multi', isView: Guard<View>, isJoined: Guard<Joined>) {
    this.path = path;
    this.isView = isView;
    this.isJoined = isJoined;
  }

  /** Make a room as its first player wants it. */
  create<T>(wishes: object, isCreated: Guard<T>): Promise<T> {
    return readRoomReply({ method: 'POST', path: this.path, body: wishes }, isCreated);
  }

  /** Take a seat with this browser's key, or learn that there is none left. */
  join({ code, token }: Seat): Promise<Joined> {
    return readRoomReply({ method: 'POST', path: `${this.path}/${code}/join`, token }, this.isJoined);
  }

  /** The room as this player sees it, or a spectator with an unknown token or none. */
  read(code: string, token: string | null): Promise<View> {
    return readRoomReply({ method: 'GET', path: `${this.path}/${code}`, token }, this.isView);
  }

  /** Something the player of a seat does in a room. */
  act({ code, token, version }: Actor, action: string, body?: object): Promise<RoomAction<View>> {
    return sendRoomAction({ path: `${this.path}/${code}/${action}`, token, body: { ...body, version } }, this.isView);
  }
}
