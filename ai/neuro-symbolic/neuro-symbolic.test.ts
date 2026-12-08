import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELLS, boardFromLabels, idx, parseLabel } from '@gomoku/shared/rules';
import {
  MOCK_BOARD, boardFromPicture, boardToRows, checkPosition, compareReadings, mockModel,
  parseReading, readWithFeedback, rotate, unrotate,
} from './index.ts';
import type { ChatMessage, ModelCall } from './index.ts';

const L = (s: string) => parseLabel(s)!;
const json = (rows: string[], uncertain: unknown = []) => JSON.stringify({ rows, uncertain });
const EMPTY_ROWS = boardToRows(new Array(CELLS).fill(0));

/** A fake model that replies with the given answers in turn, and records what it was sent. */
function scripted(answers: string[]): ModelCall & { calls: ChatMessage[][] } {
  const calls: ChatMessage[][] = [];
  const fn = (async (messages: ChatMessage[]) => { calls.push(structuredClone(messages)); return answers[calls.length - 1] ?? answers.at(-1)!; }) as ModelCall & { calls: ChatMessage[][] };
  fn.calls = calls;
  return fn;
}

// ---------- gate 1: shape ----------

test('gate 1 accepts a well-formed answer, with or without reasoning and code fences', () => {
  const rows = boardToRows(MOCK_BOARD);
  for (const raw of [json(rows), '<think>let me look…</think>\n```json\n' + json(rows) + '\n```']) {
    const r = parseReading(raw);
    assert.ok(r.ok);
    assert.deepEqual(r.reading.board, MOCK_BOARD);
  }
  // spaces inside a row are tolerated
  const spaced = parseReading(json(rows.map((row) => row.split('').join(' '))));
  assert.ok(spaced.ok);
});

test('gate 1 rejects the wrong shape, with a reason the model can act on', () => {
  const cases: [string, RegExp][] = [
    ['the board is empty', /not valid JSON/],
    [JSON.stringify({ board: EMPTY_ROWS }), /no "rows"/],
    [json(EMPTY_ROWS.slice(0, 14)), /exactly 15 rows, but it has 14/],
    [json([...EMPTY_ROWS.slice(0, 14), '..............']), /Row 15 must have exactly 15 characters, but it has 14/],
    [json([...EMPTY_ROWS.slice(0, 14), '.......B.......']), /Row 15 uses characters other than.*"B"/],
  ];
  for (const [raw, why] of cases) {
    const r = parseReading(raw);
    assert.equal(r.ok, false, raw);
    assert.match((r as { errors: string[] }).errors.join(' '), why);
  }
});

test('gate 1 keeps well-formed "uncertain" points and quietly drops the rest', () => {
  const r = parseReading(json(EMPTY_ROWS, [[1, 1], [8, 8], [0, 3], [16, 2], 'x', [2]]));
  assert.ok(r.ok);
  assert.deepEqual(r.reading.uncertain, [idx(0, 0), idx(7, 7)]);
});

// ---------- gate 2: rules ----------

test('gate 2 accepts real positions and works out whose move it is', () => {
  assert.deepEqual(checkPosition(new Array(CELLS).fill(0)), { ok: true, facts: { black: 0, white: 0, toMove: 1, winner: null } });
  const oneMore = checkPosition(boardFromLabels('H8 I9', 'G8'));
  assert.ok(oneMore.ok);
  assert.equal(oneMore.facts.toMove, 2);
  const blackWon = checkPosition(boardFromLabels('D8 E8 F8 G8 H8', 'D9 E9 F9 G9'));
  assert.ok(blackWon.ok);
  assert.equal(blackWon.facts.winner, 1);
});

test('gate 2 proves impossible readings wrong', () => {
  const bad: [string, string, RegExp][] = [
    ['H8', 'G8 G9', /1 black.*2 white.*impossible/],                     // white ahead
    ['H8 H9 H10', 'G8', /3 black.*1 white.*impossible/],                  // black two ahead
    ['A1 B1 C1 D1 E1', 'A3 B3 C3 D3 E3', /Both black and white have five/],
    ['D8 E8 F8 G8 H8', 'D9 E9 F9 G9 A1', /Black has five.*must have one stone more/],
    ['D8 E8 F8 G8 A1 B1', 'D9 E9 F9 G9 H9', /White has five.*as many stones as black/],
  ];
  for (const [b, w, why] of bad) {
    const r = checkPosition(boardFromLabels(b, w));
    assert.equal(r.ok, false, `${b} / ${w}`);
    assert.match((r as { errors: string[] }).errors.join(' '), why);
  }
});

// ---------- gate 3: two readings ----------

test('turning a board and turning it back gives the same board', () => {
  assert.deepEqual(unrotate(rotate(MOCK_BOARD)), MOCK_BOARD);
  // the top-left corner goes to the top-right when the picture turns clockwise
  const corner = boardFromLabels('A15', '');
  assert.equal(rotate(corner)[idx(0, 14)], 1);
});

test('gate 3 flags exactly the points where the two readings disagree', () => {
  assert.deepEqual(compareReadings(MOCK_BOARD, rotate(MOCK_BOARD)), []);
  const turned = rotate(MOCK_BOARD);
  const other = [...MOCK_BOARD];
  other[L('H8')] = 0;
  other[L('A1')] = 2;
  assert.deepEqual(compareReadings(MOCK_BOARD, rotate(other)).sort((a, b) => a - b), [L('A1'), L('H8')].sort((a, b) => a - b));
  assert.equal(turned.length, CELLS);
});

// ---------- the loop ----------

test('the loop sends each problem back and stops at the first good answer', async () => {
  const good = boardToRows(MOCK_BOARD);
  const model = scripted([json(good.slice(0, 13)), json(boardToRows(boardFromLabels('H8 H9 H10', ''))), json(good)]);
  const out = await readWithFeedback('data:image/png;base64,AAAA', model);
  assert.deepEqual(out.board, MOCK_BOARD);
  assert.deepEqual(out.attempts.map((a) => a.failedGate), [1, 2, null]);
  assert.ok(out.attempts.every((a) => a.model === null)); // a plain-text answer does not say which model
  // the conversation grows: picture, answer, feedback, answer, feedback, answer
  assert.equal(model.calls.length, 3);
  assert.equal(model.calls[2].length, 5);
  const firstFeedback = model.calls[1][2].content as string;
  assert.match(firstFeedback, /exactly 15 rows, but it has 13/);
  assert.match(model.calls[2][4].content as string, /3 black.*0 white/);
  // the picture is sent once, in the first message
  assert.equal(JSON.stringify(model.calls[2]).match(/image_url/g)?.length, 2); // type name + key
});

test('the loop gives up after three tries and reports why', async () => {
  const out = await readWithFeedback('data:,', scripted(['no idea']));
  assert.equal(out.board, null);
  assert.equal(out.attempts.length, 3);
  assert.ok(out.attempts.every((a) => a.failedGate === 1));
  assert.equal(out.attempts[2].feedback, null); // nothing is sent after the last try
});

test('the whole pipeline with the mock model exercises every gate', async () => {
  const out = await boardFromPicture('data:image/png;base64,MAIN', 'data:image/png;base64,TURNED', mockModel());
  assert.deepEqual(out.board, MOCK_BOARD);
  assert.deepEqual(out.main.attempts.map((a) => a.failedGate), [1, 2, null]);
  assert.deepEqual(out.check?.attempts.map((a) => a.failedGate), [null]);
  assert.ok(out.main.attempts.every((a) => a.model === 'mock')); // which model answered is kept per try
  assert.equal(out.disagreements, 2);             // one stone on the wrong point = two points differ
  assert.ok(out.suspects.includes(idx(7, 6)));    // the model's own doubt is kept too
  assert.equal(out.toMove, 1);                    // 6 black, 6 white: black to move
  assert.equal(out.winner, null);
});

test('without a turned picture there is no comparison, and a failed reading returns no board', async () => {
  const one = await boardFromPicture('data:,A', null, scripted([json(boardToRows(MOCK_BOARD))]));
  assert.equal(one.disagreements, null);
  assert.equal(one.check, null);
  const failed = await boardFromPicture('data:,A', 'data:,B', scripted(['?']));
  assert.equal(failed.board, null);
  assert.deepEqual(failed.suspects, []);
});
