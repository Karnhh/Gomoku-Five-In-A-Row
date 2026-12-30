// Calls to the two-player room API.
import type { AdviceInfo, First } from '@gomoku/shared/room';
import { RoomApi } from './roomApi.ts';
import type { Seat } from './roomApi.ts';
import { isCreateRoomReply, isJoinRoomReply, isRoomView } from './roomPayload.ts';

/** The rooms for two players. */
export const twoPlayerApi = new RoomApi('/rooms', isRoomView, isJoinRoomReply);

/** To answer or withdraw a request. */
export type Answer = 'accept' | 'decline' | 'cancel';

/** Create a room for two. */
export const createRoom = (first: First, minutes: number) => twoPlayerApi.create({ first, minutes }, isCreateRoomReply);
/** Set the desired state explicitly so a retry cannot toggle it back. */
export const sendReady = (seat: Seat, ready: boolean, game: number) => twoPlayerApi.act(seat, 'ready', { ready, game });
/** Place a stone, with what the advisor was showing. */
export const sendMove = (seat: Seat, cell: number, advice: AdviceInfo) =>
  twoPlayerApi.act(seat, 'move', { cell, advice });
/** Give up the game. */
export const sendResign = (seat: Seat) => twoPlayerApi.act(seat, 'resign');
/** Ask to take back the last move, or answer or withdraw such a request. */
export const sendUndo = (seat: Seat, action: 'request' | Answer) => twoPlayerApi.act(seat, 'undo', { action });
/** Ask for a time-out of so many seconds. */
export const askForPause = (seat: Seat, seconds: number) =>
  twoPlayerApi.act(seat, 'pause', { action: 'request', seconds });
/** Answer the opponent's request for a time-out, or withdraw one's own. */
export const answerPause = (seat: Seat, action: Answer) => twoPlayerApi.act(seat, 'pause', { action });
/** Ask for another game; the second request starts it. */
export const sendRematch = (seat: Seat) => twoPlayerApi.act(seat, 'rematch');
