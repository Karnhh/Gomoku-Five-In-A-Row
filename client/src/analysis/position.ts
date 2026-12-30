// The position on the analysis board, and everything that can be done to it.
import { BLACK, EMPTY, WHITE, boardFromLabels, emptyBoard, findWinner, isFull, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { SAMPLE, countStones, setupBoard } from '../data/positions.ts';

/** What stands on the analysis board. */
export interface Position {
  board: number[];
  turn: Player;
  /** the last stone placed, for the marker; null for a loaded position */
  last: number | null;
  /** points a picture import marked for checking; each one clears once that point is edited */
  suspects: number[];
}

/** What a tap does while setting up: alternate colors, always black, always white, or erase. */
export type Brush = 'auto' | Player | typeof EMPTY;

/** An empty board, with black to move. */
export const emptyPosition = (): Position => ({ board: emptyBoard(), turn: BLACK, last: null, suspects: [] });

/** The example that the page offers. */
export const samplePosition = (): Position => ({
  ...emptyPosition(),
  board: setupBoard(SAMPLE),
  turn: SAMPLE.turn,
});

/** The position in a link such as ?b=H8.I9&w=G8&t=1 (see analyzeLink), or an empty board. */
export function positionInLink(params: URLSearchParams): Position {
  const [black, white] = [params.get('b'), params.get('w')];
  if (black === null && white === null) return emptyPosition();
  const turn = params.get('t') === String(WHITE) ? WHITE : BLACK;
  return { ...emptyPosition(), board: boardFromLabels(black ?? '', white ?? ''), turn };
}

/** Has somebody won, or is the board full? */
const isOver = ({ board }: Position): boolean => !!findWinner(board) || isFull(board);

/** The board with one point changed, which has then been looked at. */
function withPoint({ board, suspects }: Position, cell: number, stone: number): Pick<Position, 'board' | 'suspects'> {
  const changed = [...board];
  changed[cell] = stone;
  return { board: changed, suspects: suspects.filter((suspect) => suspect !== cell) };
}

/** The next move of the game, or null where none is possible. */
export function played(position: Position, cell: number): Position | null {
  const { board, turn } = position;
  if (board[cell] !== EMPTY || isOver(position)) return null;
  return { ...withPoint(position, cell, turn), turn: other(turn), last: cell };
}

/** A free edit of one point, or null if it leaves the stones as they are. */
export function edited(position: Position, cell: number, brush: Brush): Position | null {
  const stone = position.board[cell];
  // the same color again takes the stone away
  const next = brush === 'auto' || brush === stone ? EMPTY : brush;
  if (next === stone) return null;
  const change = withPoint(position, cell, next);
  // The side to move follows the stone count, as in a real game: black moves
  // first, so equal counts mean it is black's turn.
  const { black, white } = countStones(change.board);
  return { ...change, turn: black <= white ? BLACK : WHITE, last: null };
}

/** After a line of play from here. */
export const afterLine = (position: Position, line: readonly number[]): Position =>
  line.reduce(
    (current, cell) => ({ ...withPoint(current, cell, current.turn), turn: other(current.turn), last: cell }),
    position,
  );
