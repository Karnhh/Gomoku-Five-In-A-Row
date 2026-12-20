// Calls to the 3–8 player room API.
import type { AdviceInfo } from '@gomoku/shared/room';
import { isCreateMultiReply, isJoinMultiReply, isMultiRoomView } from './roomPayload.ts';
import { readRoomReply, sendRoomAction } from './roomTransport.ts';

/** Create a 3–8 player room with `players` seats. */
export const createMulti = (players: number, minutes: number) =>
  readRoomReply('POST', '/multi', null, isCreateMultiReply, { players, minutes });
/** Take a seat with this browser's key, or learn that the game has started or the room is full. */
export const joinMulti = (code: string, key: string) =>
  readRoomReply('POST', `/multi/${code}/join`, key, isJoinMultiReply);
/** The room as this player (or a spectator) sees it. */
export const getMulti = (code: string, token: string | null) =>
  readRoomReply('GET', `/multi/${code}`, token, isMultiRoomView);
/** Place a stone, with what the advisor was showing. */
export const sendMultiMove = (code: string, token: string, cell: number, advice: AdviceInfo) =>
  sendRoomAction(`/multi/${code}/move`, token, isMultiRoomView, { cell, advice });
/** Start with fewer players only after everyone seated has confirmed. */
export const sendMultiStart = (code: string, token: string) =>
  sendRoomAction(`/multi/${code}/start`, token, isMultiRoomView);
/** Leave the current game; your stones stay on the board. */
export const sendMultiLeave = (code: string, token: string) =>
  sendRoomAction(`/multi/${code}/leave`, token, isMultiRoomView);
/** The first game and subsequent rounds each require fresh confirmations. */
export const sendMultiReady = (code: string, token: string, ready: boolean, game: number) =>
  sendRoomAction(`/multi/${code}/ready`, token, isMultiRoomView, { ready, game });
