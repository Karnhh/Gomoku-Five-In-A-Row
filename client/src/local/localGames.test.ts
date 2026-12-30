// Both games of this device, played at random and to their ends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAYERS, MIN_PLAYERS } from '@gomoku/shared/multi';
import { BLACK, CELLS, WHITE } from '@gomoku/shared/rules';
import { Dice } from '@gomoku/shared/testDice';
import { drawnGame } from '@gomoku/shared/testDraw';
import { point } from '@gomoku/shared/testPoint';
import { MINUTE_MS, SECOND_MS } from '@gomoku/shared/time';
import * as multi from './multiplayerGame.ts';
import * as two from './twoPlayerGame.ts';

/** Black wins with the row of H8 while White fills the row below. */
const TO_FIVE = ['H8', 'H7', 'I8', 'I7', 'J8', 'J7', 'K8', 'K7', 'L8'].map(point);

const FRIENDS = { bot: false, blackIs: 0, minutes: 3 } as const;

/** Each cell in order, a stone every second, for as long as the game accepts them. */
const playTwo = (cells: readonly number[], setup: Parameters<typeof two.startTwoPlayerGame>[0] = FRIENDS) =>
  cells.reduce(
    (game, cell, i) => two.placeTwoPlayerMove(game, { cell, expectedMoves: game.moves }, (i + 1) * SECOND_MS),
    two.startTwoPlayerGame(setup, 0),
  );
const playMulti = (players: number, cells: readonly number[], minutes = 0) =>
  cells.reduce(
    (game, cell, i) => multi.placeMultiplayerMove(game, { cell, expectedTurn: game.turn }, (i + 1) * SECOND_MS),
    multi.startMultiplayerGame(players, minutes, 0),
  );

test('five in a row ends a game of two, and taking the winning stone back reopens it', () => {
  const over = playTwo(TO_FIVE);
  assert.equal(over.result?.winner, BLACK);
  assert.equal(over.result.reason, 'five');
  assert.equal(over.result.line?.length, 5);
  assert.equal(two.placeTwoPlayerMove(over, { cell: 0, expectedMoves: over.moves }, 20_000), over);
  assert.equal(two.resignTwoPlayerGame(over, 20_000), over);
  assert.deepEqual(two.twoPlayerClock(over, 1e9), over.clock, 'the clocks of a finished game stand still');
  const reopened = two.undoTwoPlayerMove(over, 20_000);
  assert.equal(reopened.result, null);
  assert.equal(two.twoPlayerTurn(reopened), BLACK);
});

test('a full board without five is a draw for two and for more', () => {
  const pair = playTwo(drawnGame(2), { ...FRIENDS, minutes: 0 });
  assert.equal(pair.moves.length, CELLS);
  assert.deepEqual(pair.result, { winner: 0, reason: 'draw' });
  const five = playMulti(5, drawnGame(5));
  assert.equal(five.moves.length, CELLS);
  assert.deepEqual(five.result, { winner: 0, reason: 'draw' });
  assert.equal(multi.undoMultiplayerMove(five, 1).result, null);
});

test('who gives up loses, against the bot always the visitor', () => {
  const game = playTwo(TO_FIVE.slice(0, 3));
  const over = two.resignTwoPlayerGame(game, 4000);
  assert.deepEqual(over.result, { winner: BLACK, reason: 'resign' }); // it was White's turn
  assert.equal(two.canUndoTwoPlayerMove(over), false);
  assert.equal(two.undoTwoPlayerMove(over, 4000), over);
  for (const [blackIs, bot] of [
    [0, WHITE],
    [1, BLACK],
  ] as const) {
    for (const moves of [0, 1]) {
      const against = playTwo(TO_FIVE.slice(0, moves), { bot: true, blackIs, minutes: 0 });
      assert.equal(two.resignTwoPlayerGame(against, 9000).result?.winner, bot);
    }
  }
  // whoever's time is up has lost already, and cannot give up or take back any more
  assert.equal(two.resignTwoPlayerGame(game, 4 * MINUTE_MS).result?.reason, 'time');
  assert.equal(two.undoTwoPlayerMove(game, 4 * MINUTE_MS).result?.reason, 'time');
});

test('a stone cannot stand on another one, and a color belongs to one player', () => {
  const game = playTwo([point('H8')]);
  assert.equal(two.placeTwoPlayerMove(game, { cell: point('H8'), expectedMoves: game.moves }, 2000), game);
  assert.equal(two.placeTwoPlayerMove(game, { cell: CELLS, expectedMoves: game.moves }, 2000), game);
  assert.deepEqual([two.holderOf(game, BLACK), two.holderOf(game, WHITE)], [0, 1]);
  assert.deepEqual(
    [two.holderOf({ ...game, blackIs: 1 }, BLACK), two.holderOf({ ...game, blackIs: 1 }, WHITE)],
    [1, 0],
  );
  const more = playMulti(3, [point('H8')]);
  assert.equal(multi.placeMultiplayerMove(more, { cell: point('H8'), expectedTurn: 2 }, 2000), more);
  assert.equal(multi.placeMultiplayerMove(more, { cell: 0, expectedTurn: 1 }, 2000), more, 'not their turn');
});

test('three players: five in a row wins, the last stone can come back, but not one of a player who is out', () => {
  // the first player builds a row while the others play far from it and from each other
  const cells = [0, 1, 2, 3, 4].flatMap((i) => [point('D8') + i, 2 * i, CELLS - 1 - 2 * i]).slice(0, 13);
  const over = playMulti(3, cells);
  assert.equal(over.result?.winner, 1);
  assert.equal(over.result.reason, 'five');
  assert.equal(multi.placeMultiplayerMove(over, { cell: 100, expectedTurn: over.turn }, 1), over);
  assert.equal(multi.undoMultiplayerMove(over, 1).result, null);

  const start = multi.startMultiplayerGame(3, 1, 0);
  assert.equal(multi.canUndoMultiplayerMove(start), false);
  assert.equal(multi.undoMultiplayerMove(start, 1), start);
  const moved = playMulti(3, [0, 1, 2], 1);
  const out = multi.expireMultiplayerTurn(moved, 2 * MINUTE_MS);
  assert.deepEqual([out.out, out.turn], [[1], 2]);
  assert.equal(multi.canUndoMultiplayerMove(out), true, 'the last stone was the third player’s, who is still there');
  assert.deepEqual(multi.undoMultiplayerMove(moved, 2 * MINUTE_MS), out, 'time comes first');
});

test('games of two at random: colors in turns, clocks that only run down, one end', () => {
  const dice = new Dice(20_261_231);
  for (let round = 0; round < 150; round += 1) {
    const bot = dice.roll(2) === 0;
    let game = two.startTwoPlayerGame({ bot, blackIs: dice.pick([0, 1]), minutes: dice.pick([0, 1, 3]) }, 0);
    let now = 0;
    for (let step = 0; step < 60; step += 1) {
      now += dice.roll(9000);
      const before = game;
      const action = dice.roll(12);
      if (action === 0) game = two.undoTwoPlayerMove(game, now);
      else if (action === 1 && dice.roll(8) === 0) game = two.resignTwoPlayerGame(game, now);
      else if (action === 2) game = two.expireTwoPlayerTurn(game, now);
      else game = two.placeTwoPlayerMove(game, { cell: dice.roll(CELLS), expectedMoves: game.moves }, now);
      assert.equal(new Set(game.moves).size, game.moves.length, 'one stone on a point');
      assert.ok(Math.abs(game.moves.length - before.moves.length) <= (bot ? 2 : 1));
      if (before.clock && game.clock) {
        const earlier = before.clock;
        assert.ok(game.clock.every((ms, i) => ms >= 0 && ms <= earlier[i]));
      }
      if (before.result && before.result.reason !== 'five') assert.equal(game, before, 'over is over');
    }
  }
});

test('games of three to eight at random: nobody who is out has the turn, and the last one wins', () => {
  const dice = new Dice(31_122_026);
  for (let round = 0; round < 150; round += 1) {
    const players = MIN_PLAYERS + dice.roll(MAX_PLAYERS - MIN_PLAYERS + 1);
    let game = multi.startMultiplayerGame(players, dice.pick([0, 1]), 0);
    let now = 0;
    for (let step = 0; step < 80; step += 1) {
      now += dice.roll(20_000);
      if (dice.roll(10) === 0) game = multi.undoMultiplayerMove(game, now);
      else game = multi.placeMultiplayerMove(game, { cell: dice.roll(CELLS), expectedTurn: game.turn }, now);
      assert.equal(game.by.length, game.moves.length);
      assert.equal(new Set(game.moves).size, game.moves.length);
      assert.ok(game.turn >= 1 && game.turn <= players);
      if (!game.result) assert.ok(!game.out.includes(game.turn));
      if (game.result?.reason === 'time') assert.equal(game.out.length, players - 1);
      assert.ok((game.clock ?? []).every((ms) => ms >= 0));
    }
  }
});
