// The sums that every move updates, against the same worked out from the whole board in the plainest way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextActiveSeat } from '@gomoku/shared/multi';
import { ALL_CELLS, CELLS, EMPTY, WIN_LENGTH, colOf, emptyBoard, isPlayer, other, rowOf } from '@gomoku/shared/rules';
import type { Board, Player } from '@gomoku/shared/rules';
import { MultiPosition } from './multi.ts';
import type { Seats } from './multi.ts';
import { Position } from './position.ts';
import {
  ATTACK,
  DEFEND,
  DOUBLE_FOUR_AGAINST,
  EVAL_WEIGHTS,
  FOUR,
  FOUR_TO_MOVE,
  WINDOW_CELLS,
  WINDOW_COUNT,
} from './windows.ts';

/** What a window holds: its points, its stones, and the only player who has any, or 0. */
interface Held {
  cells: number[];
  stones: number;
  owner: number;
}

/** Every window of a board. */
const windowsOf = (board: Board): Held[] =>
  Array.from({ length: WINDOW_COUNT }, (_, id) => {
    const cells = WINDOW_CELLS.slice(id * WIN_LENGTH, (id + 1) * WIN_LENGTH);
    const players = cells.map((cell) => board[cell]).filter((stone) => stone !== EMPTY);
    return { cells, stones: players.length, owner: new Set(players).size === 1 ? players[0] : 0 };
  });

/** The points that give a player five. */
const gapsOf = (board: Board, player: number) =>
  new Set(
    windowsOf(board)
      .filter(({ owner, stones }) => owner === player && stones === FOUR)
      .flatMap(({ cells }) => cells.filter((cell) => board[cell] === EMPTY)),
  );

/** Σ weights of the windows that only this player can still complete. */
const linesOf = (board: Board, player: number) =>
  windowsOf(board).reduce((sum, { owner, stones }) => sum + (owner === player ? EVAL_WEIGHTS[stones] : 0), 0);

/** Is there a stone within two steps of a point? */
const isNearStone = (board: Board, cell: number): boolean =>
  ALL_CELLS.some(
    (stone) =>
      board[stone] !== EMPTY && Math.abs(rowOf(stone) - rowOf(cell)) <= 2 && Math.abs(colOf(stone) - colOf(cell)) <= 2,
  );

/** Every empty point near a stone, the best first; `worthOf` says how much it is worth to play into a window. */
function movesBy(board: Board, worthOf: (window: Held) => number): number[] {
  const windows = windowsOf(board);
  const scoreOf = (cell: number) =>
    windows.reduce((sum, window) => sum + (window.cells.includes(cell) ? worthOf(window) : 0), 0);
  return ALL_CELLS.filter((cell) => board[cell] === EMPTY && isNearStone(board, cell))
    .map((cell) => ({ cell, score: scoreOf(cell) }))
    .sort((x, y) => y.score - x.score || x.cell - y.cell)
    .map(({ cell }) => cell);
}

/** The same numbers in every run. */
function dice(seed: number): (sides: number) => number {
  let state = seed;
  return (sides) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return Math.floor((state / 2_147_483_648) * sides);
  };
}

/** Plays a game of good and bad moves, goes back now and then, and calls `check` with the board after each step. */
function wander(pos: Position | MultiPosition, seed: number, check: (board: number[]) => void): void {
  const roll = dice(seed);
  const board = emptyBoard();
  const played: number[] = [];
  for (let step = 0; step < 60; step++) {
    const back = played.length > 0 && roll(4) === 0;
    if (back) {
      const cell = played.pop()!;
      pos.unmake(cell);
      board[cell] = EMPTY;
    } else {
      const player = pos.side;
      const cell = pos.candidates(6)[roll(6)] ?? pos.nearbyEmpty()[0];
      pos.make(cell);
      board[cell] = player;
      played.push(cell);
      if (pos.isWinAt(cell, player as Player)) {
        // the game would be over: no position of a search has a five in it
        pos.unmake(cell);
        board[cell] = EMPTY;
        played.pop();
        continue;
      }
    }
    check(board);
  }
}

test('two players: Eval and the order of the moves never drift from the board', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const pos = new Position(emptyBoard(), 1);
    wander(pos, seed, (board) => {
      const [me, enemy] = [pos.side, other(pos.side)];
      const settled = () => {
        if (gapsOf(board, me).size) return FOUR_TO_MOVE;
        return gapsOf(board, enemy).size > 1 ? DOUBLE_FOUR_AGAINST : null;
      };
      const score = settled() ?? linesOf(board, me) - linesOf(board, enemy);
      assert.equal(pos.evaluate(), score, `seed ${seed}`);
      const fresh = new Position(board, me);
      assert.deepEqual([pos.features(1), pos.features(2)], [fresh.features(1), fresh.features(2)]);
      if (board.some(isPlayer)) {
        const worthOf = ({ stones, owner }: Held) => {
          if (stones === 0) return ATTACK[0] + DEFEND[0];
          if (owner === 0) return 0;
          return owner === me ? ATTACK[stones] : DEFEND[stones];
        };
        assert.deepEqual(pos.candidates(CELLS), movesBy(board, worthOf));
      }
    });
  }
});

test('three to eight players, also after some have left: the same', () => {
  const tables: Seats[] = [
    { players: 3, turn: 1 },
    { players: 4, turn: 3, out: [2] },
    { players: 6, turn: 2 },
    { players: 8, turn: 8, out: [1, 5] },
  ];
  for (const [seed, seats] of tables.entries()) {
    const { players, out = [] } = seats;
    const everyone = Array.from({ length: players }, (_, i) => i + 1);
    const pos = new MultiPosition(emptyBoard(), seats);
    wander(pos, seed + 20, (board) => {
      for (const player of everyone) {
        const lines = out.includes(player)
          ? { score: 0, fours: new Set() }
          : { score: linesOf(board, player), fours: gapsOf(board, player) };
        assert.deepEqual(pos.linesOf(player), lines, `player ${player} of ${players}`);
      }
      assert.equal(pos.evaluateFor(seats.turn), plainEval(board, seats, pos.side));
      if (board.some(Boolean)) {
        const worthOf = ({ stones, owner }: Held) => {
          if (stones === 0) return ATTACK[0];
          if (owner === 0 || out.includes(owner)) return 0;
          return owner === pos.side ? ATTACK[stones] : DEFEND[stones];
        };
        assert.deepEqual(pos.candidates(CELLS), movesBy(board, worthOf));
      }
    });
  }
});

/** Eval for the player who is advised, as the top of multi.ts describes it. */
function plainEval(board: Board, { players, turn: me, out = [] }: Seats, side: number): number {
  const others = Array.from({ length: players }, (_, i) => i + 1).filter((seat) => seat !== me && !out.includes(seat));
  let blockers = 0;
  for (let seat = side; seat !== me; seat = nextActiveSeat(seat, players, out)) {
    if (gapsOf(board, seat).size) return -FOUR_TO_MOVE;
    blockers++;
  }
  if (gapsOf(board, me).size > blockers) return FOUR_TO_MOVE;
  if (new Set(others.flatMap((seat) => [...gapsOf(board, seat)])).size > 1) return DOUBLE_FOUR_AGAINST;
  return linesOf(board, me) - Math.max(0, ...others.map((seat) => linesOf(board, seat)));
}
