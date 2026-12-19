// A stand-in for the vision model, for trying the pipeline without an API key
// (VISION_MOCK=true on the server) and for tests. It does not look at the
// picture: it always "sees" the same sample position, on a grid photographed
// slightly at an angle, and makes the kinds of mistakes real models make:
//   try 1: one white stone pointed at halfway between two lines → caught by gate 2 (geometry)
//   try 2: one black stone missed                                → caught by gate 3 (stone count)
//   try 3: right, with one stone a little off its intersection   → accepted, that point marked
// Each new picture (for example a zoomed-in second reading) starts over.

import { CELLS, SIZE, boardFromLabels, parseLabel } from '@gomoku/shared/rules';
import { gridToPicture } from './geometry.ts';
import type { ModelCall, ModelReply } from './pipeline.ts';
import type { Corners, Point } from './reader.ts';

/** The position the mock always sees. */
export const MOCK_BOARD = boardFromLabels('H8 I9 G9 H10 J8 F8', 'H9 G8 J10 I8 G10 I7');
/** Where the mock says the grid's corners are: a little tilted, like a photo. */
export const MOCK_CORNERS: Corners = {
  topLeft: [120, 150],
  topRight: [110, 860],
  bottomRight: [880, 890],
  bottomLeft: [895, 120],
};

const toPicture = gridToPicture(MOCK_CORNERS);
const round = ([y, x]: Point): Point => [Math.round(y * 10) / 10, Math.round(x * 10) / 10];

/** The answer for a board; `nudge` moves single stones by a fraction of a square (column, row). */
function answer(board: number[], nudge: Record<number, [number, number]> = {}): ModelReply {
  const black: Point[] = [];
  const white: Point[] = [];
  for (let cell = 0; cell < CELLS; cell++) {
    if (!board[cell]) continue;
    const [dc, dr] = nudge[cell] ?? [0, 0];
    const p = round(toPicture((cell % SIZE) + dc, Math.floor(cell / SIZE) + dr));
    (board[cell] === 1 ? black : white).push(p);
  }
  const c = MOCK_CORNERS;
  const corners = {
    top_left: c.topLeft,
    top_right: c.topRight,
    bottom_right: c.bottomRight,
    bottom_left: c.bottomLeft,
  };
  return { text: JSON.stringify({ corners, black, white }), model: 'mock' };
}

/** A fresh mock model. It counts its own earlier answers in the conversation to know which try it is on. */
export function mockModel(): ModelCall {
  return async (messages) => {
    const tries = messages.filter((m) => m.role === 'assistant').length;
    if (tries === 0) return answer(MOCK_BOARD, { [parseLabel('I8') as number]: [0.5, 0] });
    if (tries === 1) {
      const missed = [...MOCK_BOARD];
      missed[parseLabel('F8') as number] = 0;
      return answer(missed);
    }
    return answer(MOCK_BOARD, { [parseLabel('G8') as number]: [0.4, 0] });
  };
}
