// New room codes have disjoint final characters. Concurrent creates in different
// collections cannot choose the same code. Lookups still accept every old code.
import { randomInt } from 'node:crypto';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, isRoomCode } from '@gomoku/shared/room';

export type RoomKind = 'two' | 'multi';

const half = ROOM_CODE_ALPHABET.length / 2;
const endings = {
  two: ROOM_CODE_ALPHABET.slice(0, half),
  multi: ROOM_CODE_ALPHABET.slice(half),
};

const pick = (alphabet: string) => alphabet[randomInt(alphabet.length)];

export function newCode(kind: RoomKind): string {
  return Array.from({ length: ROOM_CODE_LENGTH - 1 }, () => pick(ROOM_CODE_ALPHABET)).join('') + pick(endings[kind]);
}

/** Only apply this to inserts. A code created before the split may be in either collection. */
export function canAllocate(code: string, kind: RoomKind): boolean {
  return isRoomCode(code) && endings[kind].includes(code.at(-1)!);
}
