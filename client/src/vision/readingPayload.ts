// What the server's answer about a picture must look like before the board, the grid and the details show it.
import type { BoardFromPicture, Corners, Point } from '@gomoku/ai/neuro-symbolic';
import { BLACK, CELLS, EMPTY, WHITE, isCell } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { isFiniteNumber, isRecord, isText, listOf, nullable, oneOf, pairOf, passes } from '../guards.ts';
import type { Guard } from '../guards.ts';

// The parts of an answer.
type Reading = BoardFromPicture['reading'];
type Attempt = Reading['attempts'][number];
type Stone = Reading['stones'][number];

// The checks for them.
const isColor: Guard<Player> = oneOf(BLACK, WHITE);
const isPoint: Guard<Point> = pairOf(isFiniteNumber);
const areStones = listOf(oneOf(EMPTY, BLACK, WHITE));
const isBoard = (value: unknown): value is number[] => areStones(value) && value.length === CELLS;
const isWhole = (value: unknown): value is number => Number.isInteger(value);

const isCorners = passes<Corners>({ topLeft: isPoint, topRight: isPoint, bottomRight: isPoint, bottomLeft: isPoint });
const isAttempt = passes<Pick<Attempt, 'errors' | 'raw' | 'model' | 'failedGate'>>({
  errors: listOf(isText),
  raw: isText,
  model: nullable(isText),
  failedGate: nullable(oneOf(1, 2, 3)),
});
const isStone = passes<Pick<Stone, 'cell' | 'point' | 'color'>>({ cell: isCell, point: isPoint, color: isColor });
const isReading = passes<Record<'attempts' | 'corners' | 'stones', unknown>>({
  attempts: listOf(isAttempt),
  corners: nullable(isCorners),
  stones: listOf(isStone),
});
const isResult = passes<Omit<BoardFromPicture, 'reading'> & { reading: unknown }>({
  board: nullable(isBoard),
  toMove: nullable(isColor),
  winner: nullable(isColor),
  disagreements: nullable(isWhole),
  suspects: listOf(isCell),
  reading: isReading,
});

/** Checks the fields that the page uses. */
export const isBoardFromPicture = (value: unknown): value is BoardFromPicture => isRecord(value) && isResult(value);
