// Web Worker wrapper: the search runs here so the page never freezes.
import { search } from '@gomoku/ai/game-playing';
import { searchMulti } from '@gomoku/ai/multiplayer';
import type { SearchResult } from '@gomoku/ai/game-playing';
import type { Player } from '@gomoku/shared/rules';

import type { EngineReply, EngineRequest } from './protocol.ts';

const ctx = self as unknown as {
  postMessage(msg: EngineReply): void;
  onmessage: ((e: MessageEvent<EngineRequest>) => void) | null;
};

ctx.onmessage = (e) => {
  const { id, board, turn, players, out, options } = e.data;
  const progress = (r: SearchResult) => ctx.postMessage({ id, done: false, result: r });
  const result =
    players > 2
      ? searchMulti(board, players, turn, options, progress, out)
      : search(board, turn as Player, options, progress);
  ctx.postMessage({ id, done: true, result });
};
