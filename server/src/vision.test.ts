import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { MOCK_BOARD, boardToRows, mockModel } from '@gomoku/ai/neuro-symbolic';
import type { ChatMessage, ModelCall } from '@gomoku/ai/neuro-symbolic';
import { createApp } from './app.ts';
import { MemoryStore } from './store.ts';
import { GEMINI, geminiModel, modelFromEnv } from './vision.ts';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
let model: (() => ModelCall | null) = () => null;
let server: Server;
let base = '';

before(async () => {
  const app = createApp(new MemoryStore(), Date.now, () => model());
  await new Promise<void>((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${(server.address() as AddressInfo).port}/api/vision`;
});
after(() => server.close());

const read = (body: unknown) => fetch(`${base}/read`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
}).then(async (r) => ({ status: r.status, body: (await r.json()) as any })); // eslint-disable-line @typescript-eslint/no-explicit-any

test('without a model the feature says it is not set up', async () => {
  model = () => null;
  const r = await read({ image: PNG });
  assert.equal(r.status, 503);
  assert.match(r.body.error, /GEMINI_API_KEY/);
});

test('pictures are validated before anything is sent to the model', async () => {
  let called = false;
  model = () => async () => { called = true; return ''; };
  assert.equal((await read({})).status, 400);
  assert.equal((await read({ image: 'http://example.com/a.png' })).status, 400);
  assert.equal((await read({ image: 'data:image/gif;base64,AAAA' })).status, 400);
  assert.equal((await read({ image: PNG, turned: 'nope' })).status, 400);
  assert.equal((await read({ image: 'data:image/png;base64,' + 'A'.repeat(3_600_000) })).status, 413);
  assert.equal(called, false);
});

test('a picture larger than the small default body limit is accepted on this route', async () => {
  model = mockModel;
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(500_000);
  const r = await read({ image: big, turned: big + 'B' });
  assert.equal(r.status, 200);
});

test('the route runs the whole pipeline and returns every attempt', async () => {
  model = mockModel;
  const r = await read({ image: PNG, turned: 'data:image/png;base64,TURNED=' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.board, MOCK_BOARD);
  assert.deepEqual(r.body.main.attempts.map((a: { failedGate: number | null }) => a.failedGate), [1, 2, null]);
  assert.equal(r.body.disagreements, 2);
  assert.equal(r.body.toMove, 1);
});

const MESSAGES: ChatMessage[] = [{ role: 'user', content: [{ type: 'text', text: 'read' }, { type: 'image_url', image_url: { url: PNG } }] }];
const ROWS = JSON.stringify({ rows: boardToRows(MOCK_BOARD) });

/** A fake fetch that answers with the given status per model, and records what was sent. */
function fakeGemini(statusFor: (model: string, call: number) => number) {
  const sent: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    sent.push({ url, headers: init.headers as Record<string, string>, body });
    const status = statusFor(body.model, sent.length);
    return status === 200
      ? new Response(JSON.stringify({ choices: [{ message: { content: ROWS } }] }), { status })
      : new Response('busy', { status });
  }) as unknown as typeof fetch;
  return { sent, fetchImpl };
}

test('the Gemini client sends the agreed request, with no temperature, and says which model answered', async () => {
  const { sent, fetchImpl } = fakeGemini(() => 200);
  const answer = await geminiModel('test-key', { fetchImpl })(MESSAGES);
  assert.deepEqual(answer, { text: ROWS, model: 'gemini-3.5-flash-lite' });
  assert.equal(sent[0].url, GEMINI.url);
  assert.equal(sent[0].headers.Authorization, 'Bearer test-key');
  assert.equal(sent[0].body.model, 'gemini-3.5-flash-lite');
  assert.equal('temperature' in sent[0].body, false);
  assert.deepEqual(sent[0].body.messages, MESSAGES);
});

test('a busy or missing model falls back to the next one', async () => {
  for (const busy of [503, 429, 404, 500]) {
    const { sent, fetchImpl } = fakeGemini((m) => (m === 'gemini-3.5-flash-lite' ? busy : 200));
    const answer = await geminiModel('k', { fetchImpl, pauseMs: 0 })(MESSAGES);
    assert.deepEqual(answer, { text: ROWS, model: 'gemini-3.1-flash-lite' }, `status ${busy}`);
    assert.deepEqual(sent.map((x) => x.body.model), ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
  }
});

test('a model that does not answer in time counts as busy, and the next one is tried', async () => {
  const sent: string[] = [];
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    const { model: m } = JSON.parse(init.body as string);
    sent.push(m);
    if (m === 'gemini-3.5-flash-lite') {
      // never answers by itself; only the time limit ends it
      return new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason)));
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: ROWS } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  const answer = await geminiModel('k', { fetchImpl, timeoutMs: 50, pauseMs: 0 })(MESSAGES);
  assert.deepEqual(answer, { text: ROWS, model: 'gemini-3.1-flash-lite' });
  assert.deepEqual(sent, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
});

test('when every model is busy it waits and goes round once more', async () => {
  const { sent, fetchImpl } = fakeGemini((_m, call) => (call <= 2 ? 503 : 200));
  const answer = await geminiModel('k', { fetchImpl, pauseMs: 0 })(MESSAGES);
  assert.deepEqual(answer, { text: ROWS, model: 'gemini-3.5-flash-lite' });
  assert.equal(sent.length, 3);
});

test('a bad key or bad request stops at once: another model would not help', async () => {
  for (const status of [400, 401, 403]) {
    const { sent, fetchImpl } = fakeGemini(() => status);
    model = () => geminiModel('k', { fetchImpl, pauseMs: 0 });
    const r = await read({ image: PNG });
    assert.equal(r.status, 502, `status ${status}`);
    assert.equal(sent.length, 1);
  }
});

test('when every model stays busy the route answers 429 or 503', async () => {
  const quota = fakeGemini(() => 429);
  model = () => geminiModel('k', { fetchImpl: quota.fetchImpl, pauseMs: 0 });
  assert.equal((await read({ image: PNG })).status, 429);
  assert.equal(quota.sent.length, 4);
  const down = fakeGemini(() => 503);
  model = () => geminiModel('k', { fetchImpl: down.fetchImpl, pauseMs: 0 });
  assert.equal((await read({ image: PNG })).status, 503);
});

test('the model list is chosen from the environment', () => {
  assert.equal(modelFromEnv({}).kind, 'off');
  assert.deepEqual(modelFromEnv({}).models, []);
  assert.equal(modelFromEnv({ VISION_MOCK: 'true', GEMINI_API_KEY: 'g' }).kind, 'mock');
  assert.deepEqual(modelFromEnv({ GEMINI_API_KEY: 'g' }).models, GEMINI.models);
  assert.equal(modelFromEnv({ GEMINI_API_KEY: 'g' }).kind, 'gemini');
  assert.deepEqual(modelFromEnv({ GEMINI_API_KEY: 'g', GEMINI_MODELS: ' gemini-4-hydrogen , gemini-3.5-flash-lite,' }).models,
    ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);
});
