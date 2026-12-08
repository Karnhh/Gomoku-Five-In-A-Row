// A stand-in for the vision model, for trying the pipeline without an API key
// (VISION_MOCK=true on the server) and for tests. It does not look at the
// picture: it always "sees" the same sample position, and makes the kinds of
// mistakes real models make, so every gate gets exercised:
//   try 1: a malformed answer (14 rows)          → caught by gate 1
//   try 2: one black stone missed                → caught by gate 2 (stone count)
//   try 3: the right position                    → accepted
//   turned picture: right, except one stone on the wrong point → flagged by gate 3

import { boardFromLabels, parseLabel } from '@gomoku/shared/rules';
import { rotate } from './checks.ts';
import { boardToRows } from './reader.ts';
import type { ChatMessage } from './reader.ts';
import type { ModelCall, ModelReply } from './pipeline.ts';

/** The position the mock always sees. */
export const MOCK_BOARD = boardFromLabels('H8 I9 G9 H10 J8 F8', 'H9 G8 J10 I8 G10 I7');

const answer = (rows: string[], uncertain: number[][] = []): ModelReply => ({ text: JSON.stringify({ rows, uncertain }), model: 'mock' });

function imageOf(messages: ChatMessage[]): string {
  const first = messages[0]?.content;
  if (Array.isArray(first)) for (const part of first) if (part.type === 'image_url') return part.image_url.url;
  return '';
}

export function mockModel(): ModelCall {
  const roles = new Map<string, 'main' | 'turned'>();
  return async (messages) => {
    const url = imageOf(messages);
    if (!roles.has(url)) roles.set(url, roles.size === 0 ? 'main' : 'turned');
    const tries = messages.filter((m) => m.role === 'assistant').length;
    if (roles.get(url) === 'turned') {
      const turned = rotate(MOCK_BOARD);
      // move one white stone to a free neighbouring point: still a legal position
      const from = turned.indexOf(2);
      const to = turned.findIndex((v, i) => v === 0 && Math.abs(i - from) === 1);
      turned[from] = 0; turned[to] = 2;
      return answer(boardToRows(turned));
    }
    const rows = boardToRows(MOCK_BOARD);
    if (tries === 0) return answer(rows.slice(0, 14));
    if (tries === 1) {
      const missed = [...MOCK_BOARD];
      missed[parseLabel('F8') as number] = 0;
      return answer(boardToRows(missed));
    }
    return answer(rows, [[8, 7]]);
  };
}
