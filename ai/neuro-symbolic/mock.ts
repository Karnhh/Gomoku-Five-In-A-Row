// A stand-in for the vision model, for trying the pipeline without an API key
// (VISION_MOCK=true on the server) and for tests. It does not look at the
// picture: it always "sees" the same sample position, on a grid photographed
// slightly at an angle, and makes the kinds of mistakes real models make:
//   try 1: one white stone pointed at halfway between two lines → caught by gate 2 (geometry)
//   try 2: one black stone missed                                → caught by gate 3 (stone count)
//   try 3: right, with one stone a little off its intersection   → accepted, that point marked
// Each new picture (for example a zoomed-in second reading) starts over.

import { ALL_CELLS, BLACK, EMPTY, WHITE, boardFromLabels, cellLabel, colOf, rowOf } from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';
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
const TENTHS = 10;
/** Models answer with one decimal at most. */
const round = ([y, x]: Point): Point => [Math.round(y * TENTHS) / TENTHS, Math.round(x * TENTHS) / TENTHS];

/** The answer for a board. A stone of `nudged`, by its label, is pointed at a fraction of a square too far right. */
function answer(board: Board, nudged: Readonly<Record<string, number>> = {}): ModelReply {
  const pointsOf = (color: Player) =>
    ALL_CELLS.filter((cell) => board[cell] === color).map((cell) =>
      round(toPicture(colOf(cell) + (nudged[cellLabel(cell)] ?? 0), rowOf(cell))),
    );
  const { topLeft, topRight, bottomRight, bottomLeft } = MOCK_CORNERS;
  const corners = { top_left: topLeft, top_right: topRight, bottom_right: bottomRight, bottom_left: bottomLeft };
  const reading = { corners, black: pointsOf(BLACK), white: pointsOf(WHITE) };
  return { text: JSON.stringify(reading), model: 'mock' };
}

/** What the mock answers at each try; the last answer is right and stays. */
const ANSWERS: readonly ModelReply[] = [
  answer(MOCK_BOARD, { I8: 0.5 }),
  answer(MOCK_BOARD.map((stone, cell) => (cellLabel(cell) === 'F8' ? EMPTY : stone))),
  answer(MOCK_BOARD, { G8: 0.4 }),
];

/** A fresh mock model. It counts its own earlier answers in the conversation to know which try it is on. */
export function mockModel(): ModelCall {
  return async (messages) => {
    const tries = messages.filter(({ role }) => role === 'assistant').length;
    return ANSWERS[Math.min(tries, ANSWERS.length - 1)];
  };
}
