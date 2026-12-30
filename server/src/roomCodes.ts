// New room codes have disjoint final characters. Concurrent creates in different
// collections cannot choose the same code. Lookups still accept every old code.
import { randomInt } from 'node:crypto';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, isRoomCode } from '@gomoku/shared/room';

/** The two kinds of room: for two players, and for three to eight. */
export type RoomKind = 'two' | 'multi';

const HALF = ROOM_CODE_ALPHABET.length / 2;
const ENDINGS: Readonly<Record<RoomKind, string>> = {
  two: ROOM_CODE_ALPHABET.slice(0, HALF),
  multi: ROOM_CODE_ALPHABET.slice(HALF),
};

/** One character at random. */
const pick = (alphabet: string) => alphabet[randomInt(alphabet.length)];

/** A random code for a new room. Nobody has checked yet whether it is free. */
export function newCode(kind: RoomKind): string {
  const start = Array.from({ length: ROOM_CODE_LENGTH - 1 }, () => pick(ROOM_CODE_ALPHABET));
  return [...start, pick(ENDINGS[kind])].join('');
}

/** Only apply this to inserts. A code created before the split may be in either collection. */
export const canAllocate = (code: string, kind: RoomKind): boolean =>
  isRoomCode(code) && ENDINGS[kind].includes(code.slice(-1));
