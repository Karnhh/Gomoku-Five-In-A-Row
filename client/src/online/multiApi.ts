// Calls to the 3–8 player room API.
import type { AdviceInfo } from '@gomoku/shared/room';
import { RoomApi } from './roomApi.ts';
import type { Actor } from './roomApi.ts';
import { isCreateMultiReply, isJoinMultiReply, isMultiRoomView } from './roomPayload.ts';

/** The rooms for three to eight players. */
export const multiApi = new RoomApi('/multi', isMultiRoomView, isJoinMultiReply);

/** Create a 3–8 player room with `players` seats. */
export const createMulti = (players: number, minutes: number) =>
  multiApi.create({ players, minutes }, isCreateMultiReply);
/** Place a stone, with what the advisor was showing. */
export const sendMultiMove = (seat: Actor, cell: number, advice: AdviceInfo) =>
  multiApi.act(seat, 'move', { cell, advice });
/** Start with fewer players only after everyone seated has confirmed. */
export const sendMultiStart = (seat: Actor) => multiApi.act(seat, 'start');
/** Leave the current game; your stones stay on the board. */
export const sendMultiLeave = (seat: Actor) => multiApi.act(seat, 'leave');
/** The first game and subsequent rounds each require fresh confirmations. */
export const sendMultiReady = (seat: Actor, ready: boolean, game: number) =>
  multiApi.act(seat, 'ready', { ready, game });
