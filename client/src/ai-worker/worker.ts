// Web Worker wrapper: the search runs here so the page never freezes.
import { search } from '@gomoku/ai/game-playing';
import { searchMulti } from '@gomoku/ai/multiplayer';
import type { SearchResult } from '@gomoku/ai/game-playing';
import { isPlayer } from '@gomoku/shared/rules';
import type { EngineReply, EngineRequest } from './protocol.ts';

/** This worker, with the messages it gets and sends. */
const worker = self as unknown as {
  postMessage(reply: EngineReply): void;
  onmessage: ((event: MessageEvent<EngineRequest>) => void) | null;
};

worker.onmessage = ({ data: { id, question, options } }) => {
  const { board, turn, players = 2, out } = question;
  const progress = (result: SearchResult) => worker.postMessage({ id, done: false, result });
  const result =
    players === 2 && isPlayer(turn)
      ? search(board, turn, options, progress)
      : searchMulti(board, { players, turn, out }, options, progress);
  worker.postMessage({ id, done: true, result });
};
