// Calls to the two-player room API.
import type { AdviceInfo, First } from '@gomoku/shared/room';
import { isCreateRoomReply, isJoinRoomReply, isRoomView } from './roomPayload.ts';
import { readRoomReply, sendRoomAction } from './roomTransport.ts';

/** Create a two-player room. */
export const createRoom = (first: First, minutes: number) =>
  readRoomReply('POST', '/rooms', null, isCreateRoomReply, { first, minutes });
/** Take a seat with this browser's key, or learn that the room is full. */
export const joinRoom = (code: string, key: string) =>
  readRoomReply('POST', `/rooms/${code}/join`, key, isJoinRoomReply);
/** The room as this player (or a spectator, with a null or unknown token) sees it. */
export const getRoom = (code: string, token: string | null) =>
  readRoomReply('GET', `/rooms/${code}`, token, isRoomView);
/** Set the desired state explicitly so a retry cannot toggle it back. */
export const sendReady = (code: string, token: string, ready: boolean, game: number) =>
  sendRoomAction(`/rooms/${code}/ready`, token, isRoomView, { ready, game });
/** Place a stone, with what the advisor was showing. */
export const sendMove = (code: string, token: string, cell: number, advice: AdviceInfo) =>
  sendRoomAction(`/rooms/${code}/move`, token, isRoomView, { cell, advice });
/** Resign the game. */
export const sendResign = (code: string, token: string) => sendRoomAction(`/rooms/${code}/resign`, token, isRoomView);
/** Ask to take back the last move, or answer or withdraw such a request. */
export const sendUndo = (code: string, token: string, action: 'request' | 'accept' | 'decline' | 'cancel') =>
  sendRoomAction(`/rooms/${code}/undo`, token, isRoomView, { action });
/** Ask for a time-out of `seconds`, or answer or withdraw such a request. */
export const sendPause = (
  code: string,
  token: string,
  action: 'request' | 'accept' | 'decline' | 'cancel',
  seconds?: number,
) => sendRoomAction(`/rooms/${code}/pause`, token, isRoomView, { action, seconds });
/** Ask for another game; the second request starts it. */
export const sendRematch = (code: string, token: string) => sendRoomAction(`/rooms/${code}/rematch`, token, isRoomView);
