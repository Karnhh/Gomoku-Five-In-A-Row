// Random games and random requests: whatever players and strangers do, in whatever order, a room must stay a room that
// the rules allow. Every run uses the same numbers, so a failure can be repeated.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outcomeAfter } from '@gomoku/shared/multi';
import { CELLS, PLAYERS, boardFromMoves, findWinner, winningLine } from '@gomoku/shared/rules';
import { MINUTE_MS, SECOND_MS } from '@gomoku/shared/time';
import { createApp } from './app.ts';
import * as two from './game.ts';
import type { Room } from './game.ts';
import { MemoryStore } from './memoryStore.ts';
import * as multi from './multigame.ts';
import type { MultiRoom } from './multigame.ts';
import type { RoomResult } from './roomResult.ts';
import { testApi } from './testApi.ts';

/** Numbers that look random and are the same in every run. */
class Dice {
  private state: number;

  constructor(seed: number) {
    this.state = seed;
  }

  /** From 0 up to, but not including, `sides`. */
  roll(sides: number): number {
    this.state = (this.state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return Math.floor((this.state / 2_147_483_648) * sides);
  }

  pick<T>(items: readonly T[]): T {
    return items[this.roll(items.length)];
  }
}

/** Fails unless the room could have come about in a real game. */
function checkClocks(clock: readonly number[], minutes: number): void {
  for (const ms of clock) assert.ok(ms >= 0 && ms <= minutes * MINUTE_MS, `clock ${ms}`);
}

/** A two-player room must hold to the rules after every act. */
function checkRoom(room: Room, now: number): void {
  const { moves, status, winner, reason, winLine, clock, minutes, turnStartedAt, undoBy } = room;
  assert.equal(new Set(moves).size, moves.length, 'a point is taken twice');
  assert.ok(moves.every((cell) => Number.isInteger(cell) && cell >= 0 && cell < CELLS));
  checkClocks(clock, minutes);
  checkClocks(two.remaining(room, now), minutes);
  const board = boardFromMoves(moves);
  if (status === 'playing') {
    assert.deepEqual([winner, reason, winLine], [null, null, null]);
    assert.equal(findWinner(board), null, 'the game goes on after a five');
    assert.notEqual(turnStartedAt, null);
    assert.ok(room.tokens[1] && room.tokens[2]);
  }
  if (status === 'finished') {
    assert.ok(winner !== null && reason !== null);
    assert.deepEqual([turnStartedAt, undoBy], [null, null]);
    assert.equal(reason === 'five', winLine !== null);
    if (winLine) assert.ok(winLine.every((cell) => board[cell] === winner) && winningLine(board, moves.at(-1)!));
  }
  const seen = JSON.stringify(two.view(room, null, now));
  for (const token of PLAYERS.map((color) => room.tokens[color]).filter(Boolean)) assert.ok(!seen.includes(token));
}

/** So must one for more players. */
function checkMultiRoom(room: MultiRoom, now: number): void {
  const { moves, by, status, winner, reason, turn, out, players, clock, minutes = 0 } = room;
  assert.equal(new Set(moves).size, moves.length, 'a point is taken twice');
  assert.equal(by.length, moves.length);
  assert.ok(by.every((seat) => seat >= 1 && seat <= players));
  assert.equal(new Set(out).size, out.length);
  if (clock) checkClocks(clock.slice(1), minutes);
  if (status === 'playing') {
    assert.ok(turn >= 1 && turn <= players && !out.includes(turn), 'the turn of somebody who left');
    assert.ok(players - out.length >= 2, 'a game of one');
    assert.deepEqual([winner, reason], [null, null]);
    if (moves.length) assert.equal(outcomeAfter(multi.boardOf(room), moves.at(-1)!), null);
  }
  if (status === 'finished') {
    assert.equal(turn, 0);
    assert.ok(winner !== null && reason !== null);
    if (reason === 'last' || reason === 'time') assert.equal(out.length, players - 1);
    if (winner) assert.ok(!out.includes(winner));
  }
  const seen = JSON.stringify(multi.multiView(room, null, now));
  for (const token of room.tokens.filter(Boolean)) assert.ok(!seen.includes(token));
}

/** The room as the store would keep it, with the next version, or as it was if the act was refused. */
const after = <R extends { version: number }>(room: R, result: RoomResult<R>): R =>
  result.ok && result.room !== room ? { ...result.room, version: room.version + 1 } : room;

/** A version of the room that the player may have on screen: mostly the present one, sometimes an older one or none. */
const sawOf = (dice: Dice, version: number) => dice.pick([version, version, version, version - 1, 0, undefined]);

/** Something that a player of two may try, half of the time a move of whoever has the turn. */
function tryAnything(room: Room, dice: Dice, { now, cells }: { now: number; cells: number }): RoomResult<Room> {
  const act = { seat: dice.pick(PLAYERS), now, saw: sawOf(dice, room.version) };
  const action = dice.pick(['request', 'accept', 'decline', 'cancel'] as const);
  switch (dice.roll(14)) {
    case 0:
      return two.move(room, act, dice.pick([-1, 1.5, CELLS, null, 'H8', dice.roll(CELLS)]));
    case 1:
      return two.undo(room, act, action);
    case 2:
      return two.pause(room, act, { action, seconds: dice.pick([5, 60, 4, 'x']) });
    case 3:
      return two.setReady(room, act, { ready: dice.pick([true, true, false]), game: dice.pick([room.game, 1]) });
    case 4:
      return two.rematch(room, act);
    case 5:
      return dice.roll(12) ? two.join(room, 'stranger', now) : two.resign(room, act);
    default:
      return two.move(room, { ...act, seat: two.turnOf(room) }, dice.roll(cells));
  }
}

test('two players who press anything at any time never break the rules', () => {
  const reached = new Set<string>();
  for (let seed = 1; seed <= 150; seed++) {
    const dice = new Dice(seed);
    let now = 1000;
    let room = two.createRoom({ code: 'ABCDE', hostToken: 'host', first: 'me', minutes: dice.pick([0, 3]) }, now);
    room = after(room, two.join(room, 'guest', now));
    const cells = dice.pick([CELLS, 40, 12]); // some games are played in a small corner, so that fives happen
    for (let step = 0; step < 160; step++) {
      now += dice.pick([10, 400, 2 * SECOND_MS, 20 * SECOND_MS]);
      const over = two.timeout(room, now);
      if (over) {
        assert.ok(over.at <= now);
        room = { ...over.room, version: room.version + 1 };
      }
      room = after(room, tryAnything(room, dice, { now, cells }));
      checkRoom(room, now);
      reached.add(room.reason ?? room.status);
    }
  }
  assert.deepEqual([...reached].sort(), ['five', 'playing', 'resign', 'time', 'waiting']);
});

/** The same in a room for more. */
function tryAnythingOfMany(
  room: MultiRoom,
  dice: Dice,
  { now, cells }: { now: number; cells: number },
): RoomResult<MultiRoom> {
  const act = { seat: 1 + dice.roll(room.players), now, saw: sawOf(dice, room.version) };
  const game = room.status === 'finished' ? room.game + 1 : room.game;
  switch (dice.roll(16)) {
    case 0:
      return multi.moveMulti(room, act, dice.pick([-1, CELLS, '1', dice.roll(CELLS)]));
    case 1:
      return multi.joinMulti(room, `t${dice.roll(1_000_000)}`, now);
    case 2:
    case 3:
    case 4:
    case 5:
      return multi.setMultiReady(room, act, { ready: dice.roll(8) > 0, game });
    case 6:
      return multi.startMulti(room, act);
    case 7:
      return dice.roll(4) ? multi.newGameMulti(room, act) : multi.leaveMulti(room, act);
    default: {
      // often beside the stone they placed last, or nobody would ever get five
      const beside = (room.moves[room.by.lastIndexOf(room.turn)] ?? 0) + 1;
      return multi.moveMulti(room, { ...act, seat: room.turn }, dice.roll(3) ? beside : dice.roll(cells));
    }
  }
}

test('nor do three to eight', () => {
  const reached = new Set<string>();
  for (let seed = 1; seed <= 150; seed++) {
    const dice = new Dice(seed);
    let now = 1000;
    const players = 3 + dice.roll(6);
    let room = multi.createMultiRoom({ code: 'ABCDE', hostToken: 't1', players, minutes: dice.pick([0, 3]) }, now);
    const cells = dice.pick([CELLS, 30]);
    for (let step = 0; step < 200; step++) {
      now += dice.pick([10, 400, 5 * SECOND_MS, 40 * SECOND_MS]);
      const expired = multi.expireClocks(room, now);
      for (const [i, { at }] of expired.entries()) assert.ok(at <= now && at >= (expired[i - 1]?.at ?? 0));
      const passed = expired.at(-1)?.room ?? multi.skipOffline(room, now);
      if (passed) room = { ...passed, version: room.version + 1 };
      room = after(room, tryAnythingOfMany(room, dice, { now, cells }));
      if (dice.roll(3)) room = multi.seenNow(room, { seat: 1 + dice.roll(room.players), now });
      checkMultiRoom(room, now);
      reached.add(room.reason ?? room.status);
    }
  }
  assert.deepEqual([...reached].sort(), ['five', 'last', 'playing', 'time', 'waiting']);
});

/** A clock that moves with every look. */
function tick(): number {
  time += 5;
  return time;
}
let time = 1000;
const { call, send } = testApi(() =>
  createApp(new MemoryStore(), tick, () => ({ kind: 'off', model: null, models: [] })),
);

/** Things that a field of a request is not supposed to be. */
const NONSENSE: readonly unknown[] = [
  null,
  true,
  -1,
  1.5,
  1e308,
  '',
  '1',
  'request',
  '__proto__',
  '$where',
  '\u0000',
  '💥'.repeat(50),
  [],
  [[]],
  {},
  { $gt: '' },
  { __proto__: null },
  { toString: 1 },
];

test('no request makes the server fail, whatever is in it', async () => {
  const dice = new Dice(7);
  const { code, token } = (await call('POST', '/rooms', undefined, { first: 'me' })).body;
  const more = (await call('POST', '/multi', undefined, { players: 3 })).body;
  const fields = ['cell', 'advice', 'action', 'seconds', 'ready', 'game', 'first', 'minutes', 'players', 'version'];
  const actions = ['join', 'ready', 'move', 'undo', 'resign', 'pause', 'rematch', 'start', 'leave', 'new-game', 'none'];
  for (let i = 0; i < 1200; i++) {
    const body = Object.fromEntries(
      fields.filter(() => dice.roll(2)).map((field) => [field, dice.pick([...NONSENSE, 1, 5, true, 'accept'])]),
    );
    const [kind, room, key] = dice.pick([
      ['/rooms', code, token],
      ['/multi', more.code, more.token],
    ] as const);
    const path = dice.pick([kind, `${kind}/${room}`, `${kind}/${dice.pick(['$ne', '%00', '..', 'ABCDEFG'])}`]);
    const target = path === kind ? path : `${path}/${dice.pick(actions)}`;
    const auth = dice.pick([key, key, undefined, 'x', 'a'.repeat(32), '💥'.codePointAt(0)!.toString(16)]);
    const { status } = await call(dice.pick(['POST', 'POST', 'GET', 'PUT', 'DELETE']), target, auth, undefined);
    assert.ok(status < 500, `${target}: ${status}`);
    const sent = await call('POST', target, auth, body);
    assert.ok(sent.status < 500, `${target} ${JSON.stringify(body)}: ${sent.status}`);
    if (sent.status >= 400 && sent.body) assert.equal(typeof (sent.body.error ?? sent.body.code), 'string');
  }
});

test('nor does a body that is no JSON object, or one that is nested without end', async () => {
  const nested = `${'['.repeat(4000)}${']'.repeat(4000)}`;
  for (const body of [
    '',
    'null',
    '1',
    '"text"',
    '[]',
    '[1,2]',
    nested,
    `{"cell":${nested}}`,
    '{"a":1',
    '{"__proto__":{"x":1}}',
  ]) {
    for (const path of ['/rooms', '/multi', '/vision/read']) {
      const { status } = await send(path, body);
      assert.ok(status < 500 || status === 503, `${path} ${body.slice(0, 20)}: ${status}`);
    }
  }
  assert.equal(({} as Record<string, unknown>).x, undefined);
});
