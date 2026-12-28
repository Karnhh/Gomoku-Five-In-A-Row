import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLACK, CENTER, WHITE, emptyBoard } from '@gomoku/shared/rules';
import type { SearchResult } from '@gomoku/ai/game-playing';
import { EngineClient } from './client.ts';
import type { EngineRequest } from './protocol.ts';

class WorkerDouble {
  onmessage: Worker['onmessage'] = null;
  onmessageerror: Worker['onmessageerror'] = null;
  onerror: Worker['onerror'] = null;
  readonly sent: EngineRequest[] = [];
  terminated = false;

  postMessage(request: EngineRequest) {
    this.sent.push(request);
  }

  terminate() {
    this.terminated = true;
  }
}

const opening: SearchResult = {
  best: CENTER,
  moves: [{ cell: CENTER, score: 0, pv: [CENTER] }],
  score: 0,
  depth: 1,
  nodes: 1,
  cutoffs: 0,
  timeMs: 1,
  iterations: [],
};

test('cancelling settles all searches and late messages cannot affect the next worker', async () => {
  const oldWorker = new WorkerDouble();
  const nextWorker = new WorkerDouble();
  const workers = [oldWorker, nextWorker];
  const client = new EngineClient(() => workers.shift()!);
  const board = emptyBoard();
  const first = client.run({ board, turn: BLACK }, {});
  const second = client.run({ board, turn: WHITE }, {});
  const oldMessageHandler = oldWorker.onmessage;
  client.cancel();
  assert.equal(oldWorker.terminated, true);
  assert.deepEqual(await Promise.all([first, second]), [{ status: 'cancelled' }, { status: 'cancelled' }]);

  let samples = 0;
  const next = client.run({ board, turn: BLACK }, {}, () => {
    samples++;
  });
  const id = nextWorker.sent[0].id;
  Reflect.apply(oldMessageHandler!, oldWorker, [
    new MessageEvent('message', { data: { id, done: true, result: opening } }),
  ]);
  Reflect.apply(nextWorker.onmessage!, nextWorker, [
    new MessageEvent('message', { data: { id, done: false, result: opening } }),
  ]);
  Reflect.apply(nextWorker.onmessage!, nextWorker, [
    new MessageEvent('message', { data: { id, done: true, result: opening } }),
  ]);
  assert.deepEqual(await next, { status: 'finished', result: opening });
  assert.equal(samples, 1);
});

test('worker failures settle pending searches including failure during worker creation', async () => {
  const board = emptyBoard();
  const worker = new WorkerDouble();
  const client = new EngineClient(() => worker);
  const pending = client.run({ board, turn: BLACK }, {});
  Reflect.apply(worker.onerror!, worker, [new Event('error')]);
  assert.deepEqual(await pending, { status: 'failed' });
  assert.equal(worker.terminated, true);

  const blocked = new EngineClient(() => {
    throw new Error('worker unavailable');
  });
  assert.deepEqual(await blocked.run({ board, turn: BLACK }, {}), { status: 'failed' });
});
