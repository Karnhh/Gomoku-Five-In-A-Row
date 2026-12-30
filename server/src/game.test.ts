// Unit tests for the two-player room logic in game.ts (pure functions, fake clock).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawnGame } from '@gomoku/shared/testDraw';
import { point } from '@gomoku/shared/testPoint';
import type { Player } from '@gomoku/shared/rules';
import {
  colorOf,
  createRoom,
  join,
  move,
  pause,
  pauseState,
  rematch,
  remaining,
  resign,
  setReady,
  spectatorCount,
  timeout,
  undo,
  view,
} from './game.ts';
import type { Result } from './game.ts';
import { ok, refused } from './testResults.ts';

/** Who acts, and when. */
const at = (seat: Player, now: number) => ({ seat, now });

/** Both players have confirmed. Host is black, clock started at t=1000. */
function started(minutes = 5) {
  const room = ok(join(createRoom({ code: 'ABCDE', hostToken: 'host', first: 'me', minutes }, 0), 'guest', 500));
  const first = ok(setReady(room, at(1, 750), { ready: true, game: 1 }));
  return ok(setReady(first, at(2, 1000), { ready: true, game: 1 }));
}

test('the host picks who moves first', () => {
  assert.equal(colorOf(createRoom({ code: 'A', hostToken: 'h', first: 'me', minutes: 5 }, 0), 'h'), 1);
  assert.equal(colorOf(createRoom({ code: 'A', hostToken: 'h', first: 'opponent', minutes: 5 }, 0), 'h'), 2);
  assert.equal(colorOf(createRoom({ code: 'A', hostToken: 'h', first: 'random', minutes: 5 }, 0, 0.1), 'h'), 1);
  assert.equal(colorOf(createRoom({ code: 'A', hostToken: 'h', first: 'random', minutes: 5 }, 0, 0.9), 'h'), 2);
});

test('joining reserves the other color without starting play or the clock', () => {
  const waiting = createRoom({ code: 'A', hostToken: 'h', first: 'opponent', minutes: 5 }, 0);
  assert.equal(waiting.status, 'waiting');
  assert.deepEqual(view(waiting, 2, 0).joined, [false, true]);
  const room = ok(join(waiting, 'g', 500));
  assert.equal(room.status, 'waiting');
  assert.deepEqual(view(room, null, 500).joined, [true, true]);
  assert.deepEqual(view(room, null, 500).ready, []);
  assert.equal(colorOf(room, 'g'), 1);
  assert.equal(room.startedAt, null);
  assert.equal(room.turnStartedAt, null);
  assert.equal(timeout(room, 600_000), null);
  assert.deepEqual(remaining(room, 600_000), [300_000, 300_000]);
  assert.equal(refused(move(room, at(1, 600_000), point('H8'))).status, 409);
  // a third visitor cannot take a seat
  assert.equal(refused(join(room, 'x', 600)).status, 409);
  assert.equal(colorOf(room, 'x'), null);
  assert.equal(colorOf(room, ''), null);
});

test('players can confirm early or cancel and only the last confirmation starts the clock', () => {
  const waiting = createRoom({ code: 'A', hostToken: 'h', first: 'opponent', minutes: 5 }, 0);
  delete waiting.ready; // existing waiting rooms predate readiness
  assert.deepEqual(view(waiting, null, 0).ready, []);
  assert.equal(refused(setReady(waiting, at(1, 100), { ready: true, game: 1 })).status, 403);
  let room = ok(setReady(waiting, at(2, 100), { ready: true, game: 1 }));
  assert.equal(ok(setReady(room, at(2, 200), { ready: true, game: 1 })), room);
  room = ok(join(room, 'g', 500));
  assert.deepEqual(view(room, 1, 500).ready, [2]);
  assert.equal(room.status, 'waiting');
  room = ok(setReady(room, at(2, 750), { ready: false, game: 1 }));
  room = ok(setReady(room, at(1, 1000), { ready: true, game: 1 }));
  assert.deepEqual(room.ready, [1]);
  assert.equal(room.status, 'waiting');
  assert.equal(refused(setReady(room, at(2, 2000), { ready: true, game: 2 })).status, 409);
  room = ok(setReady(room, at(2, 3000), { ready: true, game: 1 }));
  assert.equal(room.status, 'playing');
  assert.deepEqual(room.ready, []);
  assert.equal(room.startedAt, 3000);
  assert.equal(room.turnStartedAt, 3000);
  assert.deepEqual(remaining(room, 4000), [299_000, 300_000]);
  assert.equal(refused(setReady(room, at(2, 4000), { ready: false, game: 1 })).status, 409);
});

test('moves are validated by the server', () => {
  let room = started();
  assert.match(refused(move(room, at(2, 2000), point('H8'))).error, /not your turn/);
  assert.match(refused(move(room, at(1, 2000), 999)).error, /invalid/);
  assert.match(refused(move(room, at(1, 2000), 1.5)).error, /invalid/);
  room = ok(move(room, at(1, 2000), point('H8')));
  assert.match(refused(move(room, at(2, 3000), point('H8'))).error, /invalid/); // occupied
  assert.match(refused(move(room, at(1, 3000), point('H9'))).error, /not your turn/);
  assert.match(
    refused(move(createRoom({ code: 'A', hostToken: 'h', first: 'me', minutes: 5 }, 0), at(1, 1), point('H8'))).error,
    /not in progress/,
  );
});

test('five in a row ends the game', () => {
  let room = started();
  let now = 2000;
  for (const [i, label] of ['D8', 'D9', 'E8', 'E9', 'F8', 'F9', 'G8', 'G9', 'H8'].entries()) {
    now += 1000;
    room = ok(move(room, at(i % 2 ? 2 : 1, now), point(label)));
  }
  assert.equal(room.status, 'finished');
  assert.equal(room.winner, 1);
  assert.equal(room.reason, 'five');
  assert.equal(room.winLine?.length, 5);
  assert.match(refused(move(room, at(2, now + 1), point('A1'))).error, /not in progress/);
});

test('a full board without five is a draw', () => {
  const cells = drawnGame(2);
  const room = cells.reduce((before, cell, i) => ok(move(before, at(i % 2 ? 2 : 1, 2000 + i), cell)), started(0));
  assert.deepEqual([room.status, room.winner, room.reason, room.winLine], ['finished', 0, 'draw', null]);
  assert.equal(room.moves.length, cells.length);
  assert.equal(room.turnStartedAt, null);
});

test('only the side to move loses time', () => {
  let room = started(5);
  assert.deepEqual(remaining(room, 1000), [300_000, 300_000]);
  assert.deepEqual(remaining(room, 11_000), [290_000, 300_000]);
  room = ok(move(room, at(1, 11_000), point('H8')));
  assert.deepEqual(remaining(room, 31_000), [290_000, 280_000]);
  room = ok(move(room, at(2, 31_000), point('H9')));
  assert.deepEqual(room.clock, [290_000, 280_000]);
});

test('running out of time loses', () => {
  const room = started(3);
  assert.equal(timeout(room, 1000 + 179_000), null);
  // it happens when it happens, however late somebody looks
  for (const now of [1000 + 180_000, 1000 + 500_000]) {
    const end = timeout(room, now)!;
    const { status, winner, reason, clock } = end.room;
    assert.deepEqual([status, winner, reason, clock[0]], ['finished', 2, 'time', 0]);
    assert.equal(end.at, 1000 + 180_000);
  }
  // no clock: never times out
  assert.equal(timeout(started(0), 1e12), null);
  assert.deepEqual(remaining(started(0), 1e12), [0, 0]);
});

test('resigning gives the game to the opponent', () => {
  const room = ok(resign(started(), at(2, 5000)));
  assert.equal(room.winner, 1);
  assert.equal(room.reason, 'resign');
  assert.equal(refused(resign(room, at(1, 6000))).status, 409);
});

test('undo needs the opponent to agree, and rewinds one move', () => {
  let room = started();
  assert.equal(refused(undo(room, at(1, 1500), 'request')).status, 409); // nothing to take back
  room = ok(move(room, at(1, 2000), point('H8')));
  assert.equal(refused(undo(room, at(2, 2500), 'request')).status, 409); // white has not just moved
  room = ok(undo(room, at(1, 2500), 'request'));
  assert.equal(room.undoBy, 1);
  assert.equal(refused(undo(room, at(1, 2600), 'accept')).status, 409); // cannot accept your own request
  assert.equal(refused(undo(room, at(1, 2600), 'request')).status, 409); // already pending
  const accepted = ok(undo(room, at(2, 4000), 'accept'));
  assert.deepEqual(accepted.moves, []);
  assert.equal(accepted.undoBy, null);
  assert.equal(accepted.turnStartedAt, 4000);
  assert.equal(accepted.clock[1], 300_000 - 2000); // white thought for 2 s; no refund
  const declined = ok(undo(room, at(2, 4000), 'decline'));
  assert.deepEqual(declined.moves, [point('H8')]);
  assert.equal(declined.undoBy, null);
  assert.equal(ok(undo(room, at(1, 3000), 'cancel')).undoBy, null);
  // simply playing on declines the request
  assert.equal(ok(move(room, at(2, 4000), point('H9'))).undoBy, null);
  assert.equal(refused(undo(accepted, at(2, 5000), 'accept')).status, 409); // nothing pending
});

test('a rematch needs both players and swaps colors', () => {
  let room = ok(resign(started(), at(2, 5000)));
  assert.equal(refused(rematch(started(), at(1, 1))).status, 409); // game still running
  room = ok(rematch(room, at(1, 6000)));
  assert.equal(room.status, 'finished');
  assert.equal(room.rematchBy, 1);
  room = ok(rematch(room, at(1, 6500))); // asking twice changes nothing
  assert.equal(room.status, 'finished');
  room = ok(rematch(room, at(2, 7000)));
  assert.equal(room.status, 'playing');
  assert.equal(room.game, 2);
  assert.deepEqual(room.moves, []);
  assert.equal(colorOf(room, 'host'), 2);
  assert.equal(colorOf(room, 'guest'), 1);
  assert.deepEqual(remaining(room, 7000), [300_000, 300_000]);
});

test('the view never leaks tokens', () => {
  const room = ok(move(started(), at(1, 2000), point('H8')));
  const seen = view(room, null, 2500);
  assert.equal(JSON.stringify(seen).includes('host'), false);
  assert.equal(JSON.stringify(seen).includes('guest'), false);
  assert.equal(seen.you, null);
  assert.equal(seen.turn, 2);
  assert.deepEqual(seen.online, [true, true]);
  assert.deepEqual(view(room, 2, 60_000).online, [false, false]);
});

test('time-out: the request must be well-formed and only one can be open', () => {
  const room = started();
  for (const bad of [4, 61, 0, -5, 7.5, NaN]) {
    assert.equal(refused(pause(room, at(1, 2000), { action: 'request', seconds: bad })).status, 400);
  }
  assert.equal(
    refused(
      pause(createRoom({ code: 'A', hostToken: 'h', first: 'me', minutes: 5 }, 0), at(1, 1), {
        action: 'request',
        seconds: 30,
      }),
    ).status,
    409,
  ); // not started
  const asked = ok(pause(room, at(2, 2000), { action: 'request', seconds: 30 }));
  assert.equal(pauseState(asked, 2000), 'asked');
  assert.deepEqual(view(asked, 1, 3000).pause, { by: 2, seconds: 30, state: 'asked', msLeft: 4000 });
  assert.equal(refused(pause(asked, at(1, 2500), { action: 'request', seconds: 10 })).status, 409); // one already waiting
  assert.equal(refused(pause(asked, at(2, 2500), { action: 'accept' })).status, 409); // cannot accept your own
  assert.equal(refused(pause(asked, at(1, 2500), { action: 'cancel' })).status, 409); // not your request
  assert.equal(ok(pause(asked, at(2, 2500), { action: 'cancel' })).pause, null);
  assert.equal(ok(pause(asked, at(1, 2500), { action: 'decline' })).pause, null);
  assert.equal(refused(pause(room, at(1, 2500), { action: 'accept' })).status, 409); // nothing to answer
});

test('time-out: play goes on while the request waits, and it lapses after 5 seconds', () => {
  let room = ok(pause(started(), at(2, 2000), { action: 'request', seconds: 20 }));
  // the clock keeps running and black can still move
  assert.deepEqual(remaining(room, 4000), [297_000, 300_000]);
  room = ok(move(room, at(1, 4000), point('H8')));
  assert.equal(pauseState(room, 4000), 'asked'); // the request survives the move
  assert.equal(pauseState(room, 6999), 'asked');
  assert.equal(pauseState(room, 7000), 'none'); // 5 s after it was asked
  assert.equal(view(room, 1, 7000).pause, null);
  assert.equal(refused(pause(room, at(1, 7000), { action: 'accept' })).status, 409);
  // nothing changed: white is still on the clock, and a new request can be made
  assert.deepEqual(remaining(room, 9000), [297_000, 295_000]);
  assert.equal(pauseState(ok(pause(room, at(1, 9000), { action: 'request', seconds: 5 })), 9000), 'asked');
  // a move after the lapse clears the stale request
  assert.equal(ok(move(room, at(2, 9000), point('H9'))).pause, null);
});

test('time-out: accepting stops both clocks for exactly the time asked for', () => {
  // black has been thinking since t=1000; white asks at 11 000 and black agrees at 13 000
  let room = ok(pause(started(), at(2, 11_000), { action: 'request', seconds: 30 }));
  room = ok(pause(room, at(1, 13_000), { action: 'accept' }));
  assert.equal(pauseState(room, 13_000), 'on');
  assert.deepEqual(view(room, null, 23_000).pause, { by: 2, seconds: 30, state: 'on', msLeft: 20_000 });
  // 12 s were used before the time-out; nothing is lost during it
  assert.deepEqual(remaining(room, 13_000), [288_000, 300_000]);
  assert.deepEqual(remaining(room, 30_000), [288_000, 300_000]);
  assert.deepEqual(remaining(room, 42_999), [288_000, 300_000]);
  assert.equal(timeout(room, 42_999), null);
  // nobody can move, take back or ask again while it is on
  assert.match(refused(move(room, at(1, 20_000), point('H8'))).error, /paused/);
  assert.match(refused(undo(room, at(1, 20_000), 'request')).error, /paused/);
  assert.equal(refused(pause(room, at(1, 20_000), { action: 'request', seconds: 10 })).status, 409);
  // it ends by itself: the clock runs again from 43 000 and the move is accepted
  assert.equal(pauseState(room, 43_000), 'none');
  assert.deepEqual(remaining(room, 48_000), [283_000, 300_000]);
  room = ok(move(room, at(1, 48_000), point('H8')));
  assert.deepEqual(room.clock, [283_000, 300_000]);
  assert.equal(room.pause, null);
});

test('time-out: resigning during it ends the game; a rematch starts clean', () => {
  let room = ok(pause(started(), at(1, 2000), { action: 'request', seconds: 60 }));
  room = ok(pause(room, at(2, 3000), { action: 'accept' }));
  room = ok(resign(room, at(2, 10_000)));
  assert.equal(room.status, 'finished');
  assert.equal(room.pause, null);
  assert.equal(view(room, 1, 10_000).pause, null);
  room = ok(rematch(ok(rematch(room, at(1, 11_000))), at(2, 12_000)));
  assert.equal(pauseState(room, 12_000), 'none');
  assert.deepEqual(remaining(room, 13_000), [299_000, 300_000]);
});

/** The room as it is after it has been stored, and the version that players then have on screen. */
const stored = (result: Result) => {
  const room = ok(result);
  const version = room.version + 1;
  return { room: { ...room, version }, saw: version };
};

test('an answer that comes late does not count for a newer request, whatever its length', () => {
  for (const [first, second] of [
    [5, 60],
    [30, 30],
  ]) {
    const one = stored(pause(started(), at(1, 1200), { action: 'request', seconds: first }));
    const none = stored(pause(one.room, { ...at(1, 1300), saw: one.saw }, { action: 'cancel' }));
    const two = stored(pause(none.room, { ...at(1, 1400), saw: none.saw }, { action: 'request', seconds: second }));
    for (const action of ['accept', 'decline'] as const) {
      assert.equal(refused(pause(two.room, { ...at(2, 1500), saw: one.saw }, { action })).status, 409);
    }
    // the player who asked cannot take back the new request with the old button either
    assert.equal(refused(pause(two.room, { ...at(1, 1500), saw: one.saw }, { action: 'cancel' })).status, 409);
    const on = ok(pause(two.room, { ...at(2, 1500), saw: two.saw }, { action: 'accept' }));
    assert.equal(on.pause?.until, 1500 + second * 1000);
  }
  // sent twice, an answer does not make the time-out longer
  const asked = stored(pause(started(), at(1, 1200), { action: 'request', seconds: 5 }));
  const on = stored(pause(asked.room, { ...at(2, 1300), saw: asked.saw }, { action: 'accept' }));
  assert.equal(refused(pause(on.room, { ...at(2, 1400), saw: asked.saw }, { action: 'accept' })).status, 409);
  // and pages that do not say what they saw are answered as before
  assert.ok(ok(pause(asked.room, at(2, 1300), { action: 'accept' })).pause?.until);
});

test('nor does it take back another move than the one that was asked for', () => {
  const one = stored(move(started(), at(1, 2000), point('H8')));
  const asked = stored(undo(one.room, { ...at(1, 2100), saw: one.saw }, 'request'));
  // white plays on instead of answering, black moves again and asks again
  const two = stored(move(asked.room, { ...at(2, 2200), saw: asked.saw }, point('H9')));
  const three = stored(move(two.room, { ...at(1, 2300), saw: two.saw }, point('I8')));
  assert.equal(refused(undo(three.room, { ...at(1, 2350), saw: one.saw }, 'request')).status, 409);
  const again = stored(undo(three.room, { ...at(1, 2400), saw: three.saw }, 'request'));
  assert.equal(refused(undo(again.room, { ...at(2, 2500), saw: asked.saw }, 'accept')).status, 409);
  assert.deepEqual(ok(undo(again.room, { ...at(2, 2500), saw: again.saw }, 'accept')).moves, [
    point('H8'),
    point('H9'),
  ]);
});

test('a move counts only on the board it was made for', () => {
  const start = stored(move(started(), at(1, 2000), point('H8')));
  const reply = stored(move(start.room, { ...at(2, 3000), saw: start.saw }, point('H9')));
  // black has the turn in two tabs; the move of the first one lands, white answers, and the second one comes late
  const landed = stored(move(reply.room, { ...at(1, 4000), saw: reply.saw }, point('I8')));
  const next = stored(move(landed.room, { ...at(2, 5000), saw: landed.saw }, point('I9')));
  assert.equal(refused(move(next.room, { ...at(1, 5100), saw: reply.saw }, point('J8'))).status, 409);
  // requests do not touch the board: a move made before one was seen is still good
  const asked = stored(pause(next.room, { ...at(2, 5200), saw: next.saw }, { action: 'request', seconds: 5 }));
  assert.equal(ok(move(asked.room, { ...at(1, 5300), saw: next.saw }, point('J8'))).moves.length, 5);
});

test('nothing that was sent in one game reaches the next one', () => {
  const first = started();
  const saw = first.version;
  const over = stored(resign(first, at(1, 2000)));
  const wish = stored(rematch(over.room, { ...at(1, 2100), saw: over.saw }));
  const second = stored(rematch(wish.room, { ...at(2, 2200), saw: wish.saw }));
  assert.equal(second.room.game, 2);
  assert.equal(refused(resign(second.room, { ...at(2, 2300), saw })).status, 409);
  assert.equal(refused(move(second.room, { ...at(1, 2300), saw }, point('H8'))).status, 409);
  assert.equal(refused(pause(second.room, { ...at(1, 2300), saw }, { action: 'request', seconds: 5 })).status, 409);
  const overAgain = stored(resign(second.room, { ...at(1, 2400), saw: second.saw }));
  assert.equal(refused(rematch(overAgain.room, { ...at(1, 2500), saw: over.saw })).status, 409);
  assert.equal(ok(rematch(overAgain.room, { ...at(1, 2500), saw: overAgain.saw })).rematchBy, 1);
});

test('spectators are counted only while they keep polling', () => {
  const room = { ...started(), watchers: { a: 10_000, b: 14_000, c: 1 } };
  assert.equal(spectatorCount(room, 15_000), 2);
  assert.equal(spectatorCount(room, 19_000), 1);
  assert.equal(spectatorCount(room, 30_000), 0);
  assert.equal(view(started(), 1, 2000).spectators, 0);
});
