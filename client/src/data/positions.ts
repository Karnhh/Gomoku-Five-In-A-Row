// Fixed positions used by the pages: the home page board, the theory demos and
// the pattern library, written as board labels so they are easy to read and edit.
import { ALL_CELLS, BLACK, WHITE, boardFromLabels, cellLabel, parseLabel } from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';
import type { MessageKey } from '../i18n/index.tsx';

/** A position written as labels: space-separated black and white points, and the color to move. */
export interface Setup {
  blacks: string;
  whites: string;
  turn: Player;
}

/** The board of a Setup. */
export const setupBoard = (s: Setup): number[] => boardFromLabels(s.blacks, s.whites);

export const countStones = (board: Board): { black: number; white: number } => {
  const stones = Array.from(board);
  return {
    black: stones.filter((stone) => stone === BLACK).length,
    white: stones.filter((stone) => stone === WHITE).length,
  };
};

/** Link to the analysis board with a position loaded, e.g. /analyze?b=H8.I9&w=G8&t=1 */
export function analyzeLink(board: Board, turn: Player): string {
  const labelsOf = (color: Player) =>
    ALL_CELLS.filter((cell) => board[cell] === color)
      .map(cellLabel)
      .join('.');
  return `/analyze?b=${labelsOf(BLACK)}&w=${labelsOf(WHITE)}&t=${turn}`;
}

/** Cell numbers of space-separated labels; anything that is not a label is skipped. */
export const cells = (labels: string): number[] =>
  labels
    .split(/\s+/)
    .filter(Boolean)
    .map((l) => parseLabel(l))
    .filter((c): c is number => c !== null);

/** A quiet middle-game position used by the theory demos. Black to move. */
export const SAMPLE: Setup = { blacks: 'H8 I9 G9 H10', whites: 'H9 G8 J10 I8', turn: 1 };

/** One entry of the pattern library. */
export interface Pattern {
  id: string;
  /** basic shapes, or forks (two threats at once) */
  group: 'basic' | 'fork';
  name: MessageKey;
  desc: MessageKey;
  setup: Setup;
  /** ★ points: where the side to move should play */
  keys?: string;
  /** ✕ points: where the defender must answer */
  blocks?: string;
  /** the part to show */
  view: View;
}

/** Part of the board: first row, first column, last row, last column. */
export type View = readonly [top: number, left: number, bottom: number, right: number];
const ROW: View = [5, 2, 9, 12];
const FORK: View = [2, 2, 9, 12];

/** The pattern library, in the order shown on the Patterns page. */
export const PATTERNS: Pattern[] = [
  {
    id: 'five',
    group: 'basic',
    name: 'patterns.five',
    desc: 'patterns.fiveStonesOfOneColor',
    setup: { blacks: 'E8 F8 G8 H8 I8', whites: 'E9 F9 G9 H7', turn: 2 },
    view: ROW,
  },
  {
    id: 'open-four',
    group: 'basic',
    name: 'patterns.openFour',
    desc: 'patterns.fourInRowWithBoth',
    setup: { blacks: 'F8 G8 H8 I8', whites: 'F9 G9 H7', turn: 1 },
    keys: 'E8 J8',
    view: ROW,
  },
  {
    id: 'four',
    group: 'basic',
    name: 'patterns.fourOneEndBlocked',
    desc: 'patterns.fourInRowWithOne',
    setup: { blacks: 'F8 G8 H8 I8', whites: 'E8 G9 H7', turn: 2 },
    blocks: 'J8',
    view: ROW,
  },
  {
    id: 'open-three',
    group: 'basic',
    name: 'patterns.openThree',
    desc: 'patterns.threeInRowWithBoth',
    setup: { blacks: 'G8 H8 I8', whites: 'G9 H7', turn: 1 },
    keys: 'F8 J8',
    view: ROW,
  },
  {
    id: 'split-three',
    group: 'basic',
    name: 'patterns.splitThree',
    desc: 'patterns.threeStonesWithOneGap',
    setup: { blacks: 'F8 G8 I8', whites: 'G9 H7', turn: 1 },
    keys: 'H8',
    view: ROW,
  },
  {
    id: 'closed-three',
    group: 'basic',
    name: 'patterns.closedThree',
    desc: 'patterns.threeInRowWithOne',
    setup: { blacks: 'G8 H8 I8', whites: 'F8 H7', turn: 1 },
    view: ROW,
  },
  {
    id: 'fork-43',
    group: 'fork',
    name: 'patterns.fork43',
    desc: 'patterns.oneMoveMakesFourAnd',
    setup: { blacks: 'F8 G8 H8 I9 I10', whites: 'E8 F10 G11 J12', turn: 1 },
    keys: 'I8',
    view: FORK,
  },
  {
    id: 'fork-44',
    group: 'fork',
    name: 'patterns.fork44',
    desc: 'patterns.oneMoveMakesTwoFours',
    setup: { blacks: 'F8 G8 H8 I9 I10 I11', whites: 'E8 I12 G10 K9', turn: 1 },
    keys: 'I8',
    view: FORK,
  },
  {
    id: 'fork-33',
    group: 'fork',
    name: 'patterns.fork33',
    desc: 'patterns.oneMoveMakesTwoOpen',
    setup: { blacks: 'G8 H8 I9 I10', whites: 'G10 K10 F9', turn: 1 },
    keys: 'I8',
    view: FORK,
  },
];
