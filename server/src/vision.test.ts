// End-to-end over real HTTP: the picture-reading route with a scripted model in place of Gemini.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { MOCK_BOARD, READ_FORMAT, boardToRows, mockModel } from '@gomoku/ai/neuro-symbolic';
import type { BoardFromPicture, ChatMessage, ModelCall } from '@gomoku/ai/neuro-symbolic';
import { createApp } from './app.ts';
import { GEMINI, geminiModel } from './gemini.ts';
import { MemoryStore } from './memoryStore.ts';
import { paidOnlyRegion } from './regions.ts';
import { OutOfRequests, RequestBudget } from './requestBudget.ts';
import { startTestApi, testApi } from './testApi.ts';
import { modelFromEnv } from './visionModel.ts';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
let model: () => ModelCall | null = () => null;
let mode: 'mock' | 'gemini' = 'mock';

// Isolate the route's rate-limit window between independent test cases.
let now = 0;
beforeEach(() => {
  now += 11 * 60_000;
});
const { call, send } = testApi(
  () =>
    createApp(
      new MemoryStore(),
      () => now,
      () => {
        const reader = model();
        return reader ? { kind: mode, model: reader, models: ['fixture'] } : { kind: 'off', model: null, models: [] };
      },
    ),
  '/api/vision',
);
const read = async (body: unknown) =>
  (await call('POST', '/read', undefined, body)) as { status: number; body: BoardFromPicture | { error: string } };

test('disabling both room APIs preserves mock reading and reports the disabled store', async (t) => {
  const app = createApp(null, Date.now, () => modelFromEnv({ VISION_MOCK: 'true' }));
  const { server, origin } = await startTestApi(app);
  t.after(() => server.close());
  const api = `${origin}/api`;
  const health = (await (await fetch(`${api}/health`)).json()) as { store: string; vision: string };
  assert.equal(health.store, 'disabled');
  assert.equal(health.vision, 'mock');
  for (const path of ['/rooms', '/multi', '/rooms/ABCDE/join', '/multi/ABCDE/join']) {
    const response = await fetch(api + path, { method: 'POST' });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { code: 'ROOMS_DISABLED', error: 'online rooms are unavailable' });
  }
  const reading = await fetch(`${api}/vision/read`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: PNG, expectedMode: 'mock' }),
  });
  assert.equal(reading.status, 200);
  assert.deepEqual(((await reading.json()) as BoardFromPicture).board, MOCK_BOARD);
});

test('without a model the feature says it is not set up', async () => {
  model = () => null;
  const reply = await read({ image: PNG });
  assert.equal(reply.status, 503);
  assert.ok('error' in reply.body);
  assert.match(reply.body.error, /not set up/);
});

test('an absent or stale mode cannot send a mock upload to a live provider', async () => {
  let calls = 0;
  mode = 'gemini';
  model = () => async () => {
    calls++;
    return '';
  };
  try {
    assert.equal((await read({ image: PNG })).status, 409);
    assert.equal((await read({ image: PNG, expectedMode: 'mock' })).status, 409);
    assert.equal(calls, 0);
  } finally {
    mode = 'mock';
  }
  assert.equal((await read({ image: PNG, expectedMode: 'gemini' })).status, 409);
  assert.equal(calls, 0);
});

test('the shared abort signal stops retries across models and feedback rounds', async () => {
  const controller = new AbortController();
  let sent = 0;
  const ask = geminiModel('fixture', {
    fetchImpl: async () => {
      sent++;
      controller.abort();
      return new Response('unavailable', { status: 503 });
    },
  });
  await assert.rejects(ask([], READ_FORMAT, controller.signal), { name: 'AbortError' });
  assert.equal(sent, 1);
  const next = new AbortController();
  const { boardFromPicture } = await import('@gomoku/ai/neuro-symbolic');
  await assert.rejects(
    boardFromPicture(
      PNG,
      async (_messages, _format, signal) => {
        assert.equal(signal, next.signal);
        sent++;
        next.abort();
        return '';
      },
      { signal: next.signal },
    ),
    { name: 'AbortError' },
  );
  assert.equal(sent, 2);
});

test('pictures are validated before anything is sent to the model', async () => {
  let called = false;
  model = () => async () => {
    called = true;
    return '';
  };
  assert.equal((await read({})).status, 400);
  assert.equal((await read({ image: 'http://example.com/a.png' })).status, 400);
  assert.equal((await read({ image: 'data:image/gif;base64,AAAA' })).status, 400);
  assert.equal((await read({ image: PNG, previous: [1, 2] })).status, 400);
  assert.equal((await read({ image: PNG, previous: new Array(225).fill(3) })).status, 400);
  assert.equal((await read({ image: `data:image/png;base64,${'A'.repeat(3_600_000)}` })).status, 413);
  assert.equal(called, false);
});

test('a broken or oversized request body is answered plainly, and never printed to the log', async () => {
  model = mockModel;
  const printed: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => {
    printed.push(args.map(String).join(' '));
  };
  try {
    const broken = await send('/read', '{"image": "data:image/png;base64,SECRETPICTURE');
    assert.equal(broken.status, 400);
    const huge = await send('/read', JSON.stringify({ image: `data:image/png;base64,${'A'.repeat(9_000_000)}` }));
    assert.equal(huge.status, 413);
  } finally {
    console.error = original;
  }
  assert.ok(!printed.some((line) => line.includes('SECRETPICTURE')));
});

test('a picture larger than the small default body limit is accepted on this route', async () => {
  model = mockModel;
  // a real JPEG starts with FF D8 FF ("/9j/" in base64)
  const big = `data:image/jpeg;base64,/9j/4AAQ${'A'.repeat(500_000)}`;
  const reply = await read({ image: big });
  assert.equal(reply.status, 200);
});

test('data that only claims to be a picture is refused before the model sees it', async () => {
  let calls = 0;
  model = () => async () => {
    calls++;
    return '';
  };
  // labelled PNG and JPEG, but the bytes are plain text
  for (const image of ['data:image/png;base64,aGVsbG8gd29ybGQ=', 'data:image/jpeg;base64,aGVsbG8gd29ybGQ=']) {
    const reply = await read({ image });
    assert.equal(reply.status, 400, image);
  }
  assert.equal(calls, 0);
});

test('the route runs the whole pipeline and returns every attempt', async () => {
  model = mockModel;
  const reply = await read({ image: PNG });
  assert.equal(reply.status, 200);
  assert.ok('reading' in reply.body);
  assert.deepEqual(reply.body.board, MOCK_BOARD);
  assert.deepEqual(
    reply.body.reading.attempts.map((attempt) => attempt.failedGate),
    [2, 3, null],
  );
  assert.equal(reply.body.reading.stones.length, 12);
  assert.ok(reply.body.reading.corners);
  assert.equal(reply.body.disagreements, null);
  assert.equal(reply.body.toMove, 1);
});

test('a second reading sent with the previous board is compared with it', async () => {
  model = mockModel;
  const previous = [...MOCK_BOARD];
  previous[0] = 1;
  const reply = await read({ image: PNG, previous });
  assert.equal(reply.status, 200);
  assert.ok('reading' in reply.body);
  assert.equal(reply.body.disagreements, 1);
  assert.ok(reply.body.suspects.includes(0));
});

const MESSAGES: ChatMessage[] = [
  {
    role: 'user',
    content: [
      { type: 'text', text: 'read' },
      { type: 'image_url', image_url: { url: PNG } },
    ],
  },
];
const ROWS = JSON.stringify({ rows: boardToRows(MOCK_BOARD) });
const [FIRST, SECOND] = GEMINI.models;

/** A fake fetch that answers with the given status per model, and records what was sent. */
function fakeGemini(statusFor: (model: string, count: number) => number) {
  const sent: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [];
  const fetchImpl = (async (address: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    sent.push({ url: address, headers: init.headers as Record<string, string>, body });
    const status = statusFor(body.model, sent.length);
    return status === 200
      ? new Response(JSON.stringify({ choices: [{ message: { content: ROWS } }] }), { status })
      : new Response('busy', { status });
  }) as unknown as typeof fetch;
  return { sent, fetchImpl };
}

test('the answer shape is sent as structured output, and a model that refuses it is asked again without', async () => {
  const sent: { model: string; schema: boolean }[] = [];
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    sent.push({ model: body.model, schema: 'response_format' in body });
    if (body.model === FIRST && body.response_format) {
      return new Response('response_format is not supported', { status: 400 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: ROWS } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  const ask = geminiModel('k', { fetchImpl, pauseMs: 0 });
  const first = await ask(MESSAGES, READ_FORMAT);
  assert.deepEqual(first, { text: ROWS, model: FIRST });
  assert.deepEqual(sent, [
    { model: FIRST, schema: true },
    { model: FIRST, schema: false },
  ]);
  // remembered: the next call does not try the schema with that model again
  await ask(MESSAGES, READ_FORMAT);
  assert.deepEqual(sent.slice(2), [{ model: FIRST, schema: false }]);
  // a model that accepts it gets it
  const ok = fakeGemini(() => 200);
  await geminiModel('k', { fetchImpl: ok.fetchImpl, models: [SECOND] })(MESSAGES, READ_FORMAT);
  assert.deepEqual(ok.sent[0].body.response_format, READ_FORMAT);
});

test('the Gemini client sends the agreed request, with no temperature, and says which model answered', async () => {
  const { sent, fetchImpl } = fakeGemini(() => 200);
  const answer = await geminiModel('test-key', { fetchImpl })(MESSAGES);
  assert.deepEqual(answer, { text: ROWS, model: FIRST });
  assert.equal(sent[0].url, GEMINI.url);
  assert.equal(sent[0].headers.Authorization, 'Bearer test-key');
  assert.equal(sent[0].body.model, FIRST);
  assert.equal('temperature' in sent[0].body, false);
  assert.deepEqual(sent[0].body.messages, MESSAGES);
});

test('a busy or missing model falls back to the next one', async () => {
  for (const busy of [503, 429, 404, 500]) {
    const { sent, fetchImpl } = fakeGemini((asked) => (asked === FIRST ? busy : 200));
    const answer = await geminiModel('k', { fetchImpl, pauseMs: 0 })(MESSAGES);
    assert.deepEqual(answer, { text: ROWS, model: SECOND }, `status ${busy}`);
    assert.deepEqual(
      sent.map((x) => x.body.model),
      [FIRST, SECOND],
    );
  }
});

test('a model that does not answer in time counts as busy, and the next one is tried', async () => {
  const sent: string[] = [];
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    const { model: asked } = JSON.parse(init.body as string);
    sent.push(asked);
    if (asked === FIRST) {
      // never answers by itself; only the time limit ends it
      return new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: ROWS } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  const answer = await geminiModel('k', { fetchImpl, timeoutMs: 50, pauseMs: 0 })(MESSAGES);
  assert.deepEqual(answer, { text: ROWS, model: SECOND });
  assert.deepEqual(sent, [FIRST, SECOND]);
});

test('a budget counts every request that leaves, also those to busy models, and then stops at once', async (t) => {
  const { fetchImpl, sent } = fakeGemini(() => 503);
  t.mock.method(globalThis, 'fetch', fetchImpl);
  const ask = async (most: number) => {
    const budget = new RequestBudget(most);
    const answer = geminiModel('k', { fetchImpl: budget.fetch, pauseMs: 0 })(MESSAGES, undefined, budget.signal);
    await assert.rejects(answer, most < 6 ? OutOfRequests : /./);
    return budget.sent;
  };
  assert.equal(await ask(4), 4);
  assert.equal(sent.length, 4);
  assert.equal(await ask(100), GEMINI.models.length * 2);
});

test('when every model is busy it waits and goes round once more', async () => {
  const all = GEMINI.models.length;
  const { sent, fetchImpl } = fakeGemini((_model, count) => (count <= all ? 503 : 200));
  const answer = await geminiModel('k', { fetchImpl, pauseMs: 0 })(MESSAGES);
  assert.deepEqual(answer, { text: ROWS, model: FIRST });
  assert.equal(sent.length, all + 1);
});

test('a bad key or bad request stops at once: another model would not help', async () => {
  for (const status of [400, 401, 403]) {
    const { sent, fetchImpl } = fakeGemini(() => status);
    model = () => geminiModel('k', { fetchImpl, pauseMs: 0 });
    const reply = await read({ image: PNG });
    assert.equal(reply.status, 502, `status ${status}`);
    // a 400 may be about the answer schema, so that one is asked once more without it
    assert.equal(sent.length, status === 400 ? 2 : 1);
  }
});

test('when every model stays busy the route answers 429 or 503', async () => {
  const quota = fakeGemini(() => 429);
  model = () => geminiModel('k', { fetchImpl: quota.fetchImpl, pauseMs: 0 });
  assert.equal((await read({ image: PNG })).status, 429);
  assert.equal(quota.sent.length, GEMINI.models.length * 2);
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
  assert.equal(modelFromEnv({ VERCEL_ENV: 'preview', GEMINI_API_KEY: 'g' }).kind, 'off');
  assert.equal(modelFromEnv({ VERCEL_ENV: 'preview', GEMINI_API_KEY: 'g', VISION_MOCK: 'true' }).kind, 'mock');
  assert.deepEqual(
    modelFromEnv({ GEMINI_API_KEY: 'g', GEMINI_MODELS: ' gemini-4-hydrogen , gemini-3.5-flash-lite,' }).models,
    ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
  );
});

test('on its free quota, picture reading is refused where the Gemini terms require paid use', () => {
  const gemini = { VERCEL: '1', GEMINI_API_KEY: 'k' };
  const refusedFrom = (country: string | undefined, env: NodeJS.ProcessEnv = gemini) => {
    const req = { header: (name: string) => (name === 'x-vercel-ip-country' ? country : undefined) } as never;
    return paidOnlyRegion(req, modelFromEnv(env).kind, env);
  };
  for (const country of ['DE', 'gb', 'CH']) assert.equal(refusedFrom(country), true, country);
  assert.equal(refusedFrom('TH'), false);
  for (const country of [undefined, '', 'ZZ', 'EU', 'XX', 'not-a-country']) assert.equal(refusedFrom(country), true);
  // a paid account, the stand-in model, no model, or not on Vercel: nothing is refused
  assert.equal(refusedFrom('DE', { ...gemini, GEMINI_PAID: 'true' }), false);
  assert.equal(refusedFrom('DE', { ...gemini, VISION_MOCK: 'true' }), false);
  assert.equal(refusedFrom('DE', { VERCEL: '1' }), false);
  assert.equal(refusedFrom('DE', { GEMINI_API_KEY: 'k' }), false);
});
