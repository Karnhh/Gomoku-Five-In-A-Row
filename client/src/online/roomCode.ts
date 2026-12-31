// Reads the room code field: a friend may send the code or, with "Copy link", the whole address.
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, isRoomCode } from '@gomoku/shared/room';

/** The code at the end of an invite link, also when more words surround the link. */
export function codeInLink(text: string): string | null {
  const code = /\/(?:room|multi)\/([a-z0-9]+)/i.exec(text)?.[1].toUpperCase();
  return code && isRoomCode(code) ? code : null;
}

/** 'letters': has 0, O, 1 or I, which no code has. 'length': cannot become a code by typing on. */
export type CodeProblem = 'letters' | 'length';

/** The code in the field, or what is wrong with it. Neither while a code is still being typed. */
export function readRoomCode(text: string): { code: string | null; problem: CodeProblem | null } {
  // NFKC turns the wide letters of a Japanese keyboard into plain ones. A slash stays: it is the
  // sign of a link, whose first letters must not pass for a code ("https").
  const typed = text
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[^A-Z0-9/]/g, '');
  if (isRoomCode(typed)) return { code: typed, problem: null };
  if (text.trim() && (!typed || typed.includes('/') || typed.length > ROOM_CODE_LENGTH)) {
    return { code: null, problem: 'length' };
  }
  const possible = [...typed].every((letter) => ROOM_CODE_ALPHABET.includes(letter));
  return { code: null, problem: possible ? null : 'letters' };
}
