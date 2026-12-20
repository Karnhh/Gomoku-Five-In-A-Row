// Calls to the 3–8 player room API (/api/multi). Seat keys are stored the same way
// as for two-player rooms (see api.ts); room codes are unique across both kinds.
import type { AdviceInfo } from '@gomoku/shared/room';
import type { CreateMultiReply, JoinMultiReply, MultiRoomView } from '@gomoku/shared/multiroom';
import { call } from './api.ts';

/** Create a 3–8 player room with `players` seats. */
export const createMulti = (players: number, minutes: number) =>
  call<CreateMultiReply>('POST', '/multi', null, { players, minutes });
/** Take a seat with this browser's key, or learn that the game has started or the room is full. */
export const joinMulti = (code: string, key: string) => call<JoinMultiReply>('POST', `/multi/${code}/join`, key);
/** The room as this player (or a spectator) sees it. */
export const getMulti = (code: string, token: string | null) => call<MultiRoomView>('GET', `/multi/${code}`, token);
/** Place a stone, with what the advisor was showing. */
export const sendMultiMove = (code: string, token: string, cell: number, advice: AdviceInfo) =>
  call<MultiRoomView>('POST', `/multi/${code}/move`, token, { cell, advice });
/** Start with fewer players only after everyone seated has confirmed. */
export const sendMultiStart = (code: string, token: string) =>
  call<MultiRoomView>('POST', `/multi/${code}/start`, token);
/** Leave the current game; your stones stay on the board. */
export const sendMultiLeave = (code: string, token: string) =>
  call<MultiRoomView>('POST', `/multi/${code}/leave`, token);
/** The first game and subsequent rounds each require fresh confirmations. */
export const sendMultiReady = (code: string, token: string, ready: boolean, game: number) =>
  call<MultiRoomView>('POST', `/multi/${code}/ready`, token, { ready, game });
