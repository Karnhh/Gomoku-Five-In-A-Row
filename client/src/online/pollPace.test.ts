import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IDLE_MS, PollPace, SLOW_MS, TICK_MS } from './pollPace.ts';
import type { PacedRoom } from './pollPace.ts';

const room = (version: number, more: Partial<PacedRoom> = {}): PacedRoom => ({
  version,
  status: 'finished',
  ready: [],
  rematchBy: null,
  ...more,
});

/** How often a page asks in `ms`, when its timer ticks every `every` ms, give or take `off` ms. */
function asks(pace: PollPace, from: number, ms: number, { hidden = false, every = TICK_MS, off = 0 } = {}): number {
  let count = 0;
  for (let tick = 1; tick * every <= ms; tick++) {
    const now = from + tick * every + (tick % 2 ? off : -off);
    if (!pace.due(hidden, now)) continue;
    pace.asked(now);
    count++;
  }
  return count;
}

test('whoever waits, plays or thinks for long gets news every second', () => {
  for (const status of ['waiting', 'playing'] as const) {
    const pace = new PollPace(0);
    pace.saw(room(1, { status }), 0);
    assert.equal(asks(pace, 10 * IDLE_MS, 30_000), 30, status);
  }
});

test('a finished game slows down only after a minute without a touch', () => {
  const pace = new PollPace(0);
  pace.saw(room(1), 0);
  assert.equal(asks(pace, 0, IDLE_MS - TICK_MS), 59);
  assert.equal(asks(pace, IDLE_MS, 30_000), 10);
  pace.stirred(2 * IDLE_MS);
  assert.equal(asks(pace, 2 * IDLE_MS, 30_000), 30);
});

test('the end of a long game begins the minute, and the same answer again does not', () => {
  const pace = new PollPace(0);
  pace.saw(room(1, { status: 'playing' }), 0);
  pace.saw(room(2), 5 * IDLE_MS);
  assert.equal(pace.slow(false, 6 * IDLE_MS - 1), false);
  for (let now = 5 * IDLE_MS; now < 6 * IDLE_MS; now += TICK_MS) pace.saw(room(2), now);
  assert.equal(pace.slow(false, 6 * IDLE_MS), true);
});

test('nobody loses time on the clock of a rematch that is about to start', () => {
  for (const asked of [{ rematchBy: 1 }, { rematchBy: undefined, ready: [3] }]) {
    const pace = new PollPace(0);
    pace.saw(room(1), 0);
    assert.equal(pace.slow(false, 2 * IDLE_MS), true);
    pace.saw(room(2, asked), 2 * IDLE_MS);
    assert.equal(asks(pace, 9 * IDLE_MS, 30_000), 30);
    pace.saw(room(1), 9 * IDLE_MS); // an answer that was overtaken changes nothing
    assert.equal(pace.slow(false, 20 * IDLE_MS), false);
    pace.saw(room(3), 20 * IDLE_MS); // the wish is taken back
    assert.equal(pace.slow(false, 21 * IDLE_MS), true);
  }
});

test('a hidden page keeps asking often enough to count as online', () => {
  const ONLINE_WINDOW_MS = 6000; // as in server/src/game.ts and multigame.ts
  assert.ok(2 * SLOW_MS <= ONLINE_WINDOW_MS);
  for (const off of [0, 40, 200]) {
    const pace = new PollPace(0);
    pace.saw(room(1, { status: 'playing' }), 0);
    assert.equal(asks(pace, IDLE_MS, 30_000, { hidden: true, off }), 10, `${off}`);
  }
});

test('timers that the browser slows down are not slowed down once more', () => {
  const pace = new PollPace(0);
  pace.saw(room(1), 0);
  assert.equal(asks(pace, IDLE_MS, 10 * 60_000, { hidden: true, every: 60_000 }), 10);
});
