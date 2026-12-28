// Web Worker wrapper: the search runs here so the page never freezes.
import { search } from '@gomoku/ai/game-playing';
import { searchMulti } from '@gomoku/ai/multiplayer';
import type { SearchResult } from '@gomoku/ai/game-playing';
import { isPlayer } from '@gomoku/shared/rules';

import type { EngineReply, EngineRequest } from './protocol.ts';

const ctx = self as unknown as {
  postMessage(msg: EngineReply): void;
  onmessage: ((e: MessageEvent<EngineRequest>) => void) | null;
};

ctx.onmessage = ({ data: { id, question, options } }) => {
  const { board, turn, players = 2, out } = question;
  const progress = (result: SearchResult) => ctx.postMessage({ id, done: false, result });
  const result =
    players === 2 && isPlayer(turn)
      ? search(board, turn, options, progress)
      : searchMulti(board, { players, turn, out }, options, progress);
  ctx.postMessage({ id, done: true, result });
};
