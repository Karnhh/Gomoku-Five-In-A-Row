// Unit tests for the picture-reading pipeline: geometry, the three gates, and the retry loop (with a scripted model).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELLS, boardFromLabels, idx } from '@gomoku/shared/rules';
import {
  MAX_OFFSET,
  MOCK_BOARD,
  MOCK_CORNERS,
  READ_FORMAT,
  boardFromPicture,
  boardToRows,
  checkPosition,
  compareReadings,
  cornersProblem,
  gridToPicture,
  mockModel,
  parseReading,
  pictureToGrid,
  placeStones,
  readWithFeedback,
  rowsToBoard,
} from './index.ts';
import type { ChatMessage, Corners, ModelCall, Point, ResponseFormat } from './index.ts';
import { Dice } from '@gomoku/shared/testDice';
import { point } from '@gomoku/shared/testPoint';

const SQUARE: Corners = { topLeft: [100, 100], topRight: [100, 800], bottomRight: [800, 800], bottomLeft: [800, 100] };
const snake = (corners: Corners) => ({
  top_left: corners.topLeft,
  top_right: corners.topRight,
  bottom_right: corners.bottomRight,
  bottom_left: corners.bottomLeft,
});

/** The answer a perfect model would give for `board` on a grid with these corners. */
function pointsFor(board: number[], corners: Corners = SQUARE): { corners: object; black: Point[]; white: Point[] } {
  const at = gridToPicture(corners);
  const black: Point[] = [];
  const white: Point[] = [];
  board.forEach((stone, cell) => {
    if (stone) (stone === 1 ? black : white).push(at(cell % 15, Math.floor(cell / 15)));
  });
  return { corners: snake(corners), black, white };
}
const json = (value: unknown) => JSON.stringify(value);

/** A fake model that replies with the given answers in turn, and records what it was sent. */
function scripted(answers: string[]): ModelCall & { calls: ChatMessage[][]; formats: (ResponseFormat | undefined)[] } {
  const calls: ChatMessage[][] = [];
  const formats: (ResponseFormat | undefined)[] = [];
  const fn = (async (messages: ChatMessage[], format?: ResponseFormat) => {
    calls.push(structuredClone(messages));
    formats.push(format);
    return answers[calls.length - 1] ?? answers.at(-1)!;
  }) as ModelCall & { calls: ChatMessage[][]; formats: (ResponseFormat | undefined)[] };
  fn.calls = calls;
  fn.formats = formats;
  return fn;
}

// ---------- gate 1: answer shape ----------

test('gate 1 accepts a well-formed answer, with or without reasoning and code fences', () => {
  const answer = pointsFor(MOCK_BOARD);
  for (const raw of [json(answer), `<think>let me look…</think>\n\`\`\`json\n${json(answer)}\n\`\`\``]) {
    const parsed = parseReading(raw);
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.reading.corners, SQUARE);
    assert.equal(parsed.reading.black.length + parsed.reading.white.length, 12);
  }
});

test('gate 1 rejects the wrong shape, with a reason the model can act on', () => {
  const good = pointsFor(MOCK_BOARD);
  const cases: [string, RegExp][] = [
    ['the board is empty', /not valid JSON/],
    ['[[100, 100]]', /not valid JSON/],
    ['null', /not valid JSON/],
    ['} {', /not valid JSON/],
    [json({ black: [], white: [] }), /no "corners"/],
    [json({ ...good, corners: { ...snake(SQUARE), top_left: [100] } }), /corners.top_left/],
    [json({ corners: snake(SQUARE), black: [] }), /no "white" list/],
    [
      json({
        ...good,
        black: [
          [500, 500],
          [1200, 3],
        ],
      }),
      /"black" item 2 .*\[1200,3\]/,
    ],
    [json({ ...good, white: ['H8'] }), /"white" item 1/],
  ];
  for (const [raw, why] of cases) {
    const answer = parseReading(raw);
    assert.equal(answer.ok, false, raw);
    assert.match((answer as { errors: string[] }).errors.join(' '), why);
  }
});

test('the agreed shape is also sent as a JSON schema, so providers can enforce it', () => {
  assert.equal(READ_FORMAT.type, 'json_schema');
  assert.deepEqual([...READ_FORMAT.json_schema.schema.required], ['corners', 'black', 'white']);
});

test('boards turn into the 15-line text and back', () => {
  assert.deepEqual(rowsToBoard(boardToRows(MOCK_BOARD)), MOCK_BOARD);
  assert.equal(rowsToBoard(boardToRows(MOCK_BOARD).slice(0, 14)), null);
});

// ---------- gate 2: geometry ----------

test('the homography maps the four corners exactly, and back again', () => {
  const toGrid = pictureToGrid(MOCK_CORNERS);
  const toPicture = gridToPicture(MOCK_CORNERS);
  const close = (a: readonly number[], b: readonly number[]) => a.every((value, i) => Math.abs(value - b[i]) < 1e-6);
  assert.ok(close(toGrid(MOCK_CORNERS.topLeft), [0, 0]));
  assert.ok(close(toGrid(MOCK_CORNERS.bottomRight), [14, 14]));
  assert.ok(close(toGrid(toPicture(3, 11)), [3, 11]));
  // seen from straight above, half of the way on the board is half of the way in the picture
  const [top, left] = SQUARE.topLeft;
  const [bottom, right] = SQUARE.bottomRight;
  assert.ok(close(gridToPicture(SQUARE)(7, 7), [(top + bottom) / 2, (left + right) / 2]));
});

test('any picture of a board puts every intersection back where it was, however slanted', () => {
  const dice = new Dice(15 * 15);
  /** Somewhere in a quarter of the picture. */
  const inQuarter = (down: number, right: number): Point => [down * 500 + dice.roll(500), right * 500 + dice.roll(500)];
  let tried = 0;
  while (tried < 500) {
    const corners: Corners = {
      topLeft: inQuarter(0, 0),
      topRight: inQuarter(0, 1),
      bottomRight: inQuarter(1, 1),
      bottomLeft: inQuarter(1, 0),
    };
    if (cornersProblem(corners)) continue;
    tried += 1;
    const [toGrid, toPicture] = [pictureToGrid(corners), gridToPicture(corners)];
    for (const [col, row] of [
      [0, 0],
      [14, 0],
      [14, 14],
      [0, 14],
      [dice.roll(15), dice.roll(15)],
    ]) {
      const [y, x] = toPicture(col, row);
      assert.ok(y >= -1e-6 && y <= 1000 + 1e-6 && x >= -1e-6 && x <= 1000 + 1e-6, 'inside the picture');
      const [backCol, backRow] = toGrid([y, x]);
      assert.ok(Math.hypot(backCol - col, backRow - row) < 1e-6, JSON.stringify(corners));
    }
  }
});

test('a board is read even if its horizon runs through a corner of the picture', () => {
  // the long sides, made longer, meet at the place (0, 0)
  const corners: Corners = {
    topLeft: [100, 400],
    topRight: [200, 800],
    bottomRight: [800, 800],
    bottomLeft: [400, 400],
  };
  const at = gridToPicture(corners);
  const placed = placeStones({ corners, black: [at(7, 7)], white: [at(0, 14)] });
  assert.ok(placed.ok);
  assert.deepEqual([placed.board[point('H8')], placed.board[point('A1')]], [1, 2]);
});

test('gate 2 puts every stone on its intersection, even on a tilted grid', () => {
  const answer = parseReading(json(pointsFor(MOCK_BOARD, MOCK_CORNERS)));
  assert.ok(answer.ok);
  const placed = placeStones(answer.reading);
  assert.ok(placed.ok);
  assert.deepEqual(placed.board, MOCK_BOARD);
  assert.deepEqual(placed.suspects, []);
  assert.ok(placed.stones.every((stone) => stone.offset < 1e-6));
});

test('gate 2 marks a stone a little off its intersection, and rejects one between two', () => {
  const at = gridToPicture(SQUARE);
  const reading = (black: Point[]) => ({ corners: SQUARE, black, white: [] });
  const slightly = placeStones(reading([at(7.4, 7)]));
  assert.ok(slightly.ok);
  assert.deepEqual(slightly.suspects, [point('H8')]);
  const between = placeStones(reading([at(7 + (MAX_OFFSET + 0.5) / 2, 7)]));
  assert.equal(between.ok, false);
  assert.match((between as { errors: string[] }).errors[0], /between intersections \(the nearest is H8/);
});

test('gate 2 rejects stones off the grid, two stones on one point, and corners that are not a board', () => {
  const at = gridToPicture(SQUARE);
  const off = placeStones({ corners: SQUARE, black: [[50, 50]], white: [] });
  assert.match((off as { errors: string[] }).errors[0], /outside the grid/);
  const twice = placeStones({ corners: SQUARE, black: [at(7, 7)], white: [at(7.1, 7)] });
  assert.match((twice as { errors: string[] }).errors[0], /same intersection H8/);
  const crossed: Corners = { ...SQUARE, topRight: SQUARE.bottomRight, bottomRight: SQUARE.topRight };
  assert.match(cornersProblem(crossed) ?? '', /without crossing/);
  assert.deepEqual(placeStones({ corners: crossed, black: [], white: [] }), {
    ok: false,
    errors: [cornersProblem(crossed)],
  });
  const tiny: Corners = { topLeft: [500, 500], topRight: [500, 520], bottomRight: [520, 520], bottomLeft: [520, 500] };
  assert.match(cornersProblem(tiny) ?? '', /very small area/);
  assert.equal(cornersProblem(MOCK_CORNERS), null);
});

// ---------- gate 3: rules ----------

test('gate 3 accepts real positions and works out whose move it is', () => {
  assert.deepEqual(checkPosition(new Array(CELLS).fill(0)), {
    ok: true,
    facts: { black: 0, white: 0, toMove: 1, winner: null },
  });
  const oneMore = checkPosition(boardFromLabels('H8 I9', 'G8'));
  assert.ok(oneMore.ok);
  assert.equal(oneMore.facts.toMove, 2);
  const blackWon = checkPosition(boardFromLabels('D8 E8 F8 G8 H8', 'D9 E9 F9 G9'));
  assert.ok(blackWon.ok);
  assert.equal(blackWon.facts.winner, 1);
});

test('gate 3 proves impossible readings wrong', () => {
  const bad: [string, string, RegExp][] = [
    ['H8', 'G8 G9', /1 black.*2 white.*impossible/], // white ahead
    ['H8 H9 H10', 'G8', /3 black.*1 white.*impossible/], // black two ahead
    ['A1 B1 C1 D1 E1', 'A3 B3 C3 D3 E3', /Both black and white have five/],
    ['D8 E8 F8 G8 H8', 'D9 E9 F9 G9 A1', /Black has five.*must have one stone more/],
    ['D8 E8 F8 G8 A1 B1', 'D9 E9 F9 G9 H9', /White has five.*as many stones as black/],
    // two fives without a stone in common, and ten in a row, which are two fives side by side
    ['A1 B1 C1 D1 E1 A3 B3 C3 D3 E3', 'A8 C8 E8 G8 I8 K8 M8 O8 B10', /Black has more than one five/],
    ['A1 B1 C1 D1 E1 F1 G1 H1 I1 J1', 'A8 C8 E8 G8 I8 K8 M8 O8 B10', /Black has more than one five/],
    ['A8 C8 E8 G8 I8 K8 M8 O8 B10 D10', 'A1 B1 C1 D1 E1 A3 B3 C3 D3 E3', /White has more than one five/],
  ];
  for (const [black, white, why] of bad) {
    const check = checkPosition(boardFromLabels(black, white));
    assert.equal(check.ok, false, `${black} / ${white}`);
    assert.match((check as { errors: string[] }).errors.join(' '), why);
  }
});

test('gate 3 accepts every way in which one last stone can win', () => {
  for (const [black, white] of [
    ['D8 E8 F8 G8 H8 H9 H10 H11 H12', 'A1 C1 E1 G1 I1 K1 M1 O1'], // two lines that cross at H8
    ['A1 B1 C1 D1 E1 F1 G1 H1 I1', 'A8 C8 E8 G8 I8 K8 M8 O8'], // E1 joined four and four
    ['D4 E5 F6 G7 H8 D8 E8 F8 G8 H4 H5 H6 H7', 'A1 C1 E1 G1 I1 K1 M1 O1 A3 A5 A7 A9'], // three at once
  ]) {
    const check = checkPosition(boardFromLabels(black, white));
    assert.ok(check.ok, black);
    assert.equal(check.facts.winner, 1);
  }
});

test('two readings are compared point by point', () => {
  assert.deepEqual(compareReadings(MOCK_BOARD, MOCK_BOARD), []);
  const other = [...MOCK_BOARD];
  other[point('H8')] = 0;
  other[point('A1')] = 2;
  assert.deepEqual(
    compareReadings(MOCK_BOARD, other),
    [point('A1'), point('H8')].sort((a, b) => a - b),
  );
});

// ---------- the loop ----------

test('the loop sends each problem back and stops at the first good answer', async () => {
  const good = pointsFor(MOCK_BOARD);
  const at = gridToPicture(SQUARE);
  const between = { ...good, black: [...good.black.slice(1), at(7.5, 7)] };
  const model = scripted(['no idea', json(between), json(pointsFor(boardFromLabels('H8 H9 H10', ''))), json(good)]);
  const out = await readWithFeedback('data:image/png;base64,AAAA', model, { maxTries: 4 });
  assert.deepEqual(out.board, MOCK_BOARD);
  assert.deepEqual(
    out.attempts.map((a) => a.failedGate),
    [1, 2, 3, null],
  );
  assert.deepEqual(out.corners, SQUARE);
  assert.ok(out.attempts.every((a) => a.model === null)); // a plain-text answer does not say which model
  // every call asks for the agreed shape
  assert.ok(model.formats.every((format) => format === READ_FORMAT));
  // the conversation grows: picture, answer, feedback, answer, feedback, …
  assert.equal(model.calls.length, 4);
  assert.equal(model.calls[3].length, 7);
  assert.match(model.calls[1][2].content as string, /not valid JSON/);
  assert.match(model.calls[2][4].content as string, /between intersections/);
  assert.match(model.calls[3][6].content as string, /3 black.*0 white/);
  // the picture is sent once, in the first message
  assert.equal(JSON.stringify(model.calls[3]).match(/image_url/g)?.length, 2); // type name + key
});

test('the loop gives up after three tries and reports why', async () => {
  const out = await readWithFeedback('data:,', scripted(['no idea']));
  assert.equal(out.board, null);
  assert.equal(out.attempts.length, 3);
  assert.ok(out.attempts.every((a) => a.failedGate === 1));
  assert.equal(out.attempts[2].feedback, null); // nothing is sent after the last try
});

test('an answer without stones, as for a picture without a board, is no board and is not asked again', async () => {
  const out = await readWithFeedback('data:,', scripted([json({ corners: snake(SQUARE), black: [], white: [] })]));
  assert.equal(out.board, null);
  assert.deepEqual(
    out.attempts.map(({ failedGate, feedback }) => [failedGate, feedback]),
    [[1, null]],
  );
});

test('the whole pipeline with the mock model exercises the geometry and rules gates', async () => {
  const out = await boardFromPicture('data:image/png;base64,MAIN', mockModel());
  assert.deepEqual(out.board, MOCK_BOARD);
  assert.deepEqual(
    out.reading.attempts.map((a) => a.failedGate),
    [2, 3, null],
  );
  assert.ok(out.reading.attempts.every((a) => a.model === 'mock')); // which model answered is kept per try
  assert.deepEqual(out.suspects, [idx(7, 6)]); // G8 was pointed at a little off its intersection
  assert.equal(out.disagreements, null); // no earlier reading to compare with
  assert.equal(out.toMove, 1); // 6 black, 6 white: black to move
  assert.equal(out.winner, null);
  assert.equal(out.reading.stones.length, 12);
});

test('a second reading is compared with the previous one, and a failed reading returns no board', async () => {
  const previous = [...MOCK_BOARD];
  previous[point('A1')] = 1;
  const again = await boardFromPicture('data:,A', scripted([json(pointsFor(MOCK_BOARD))]), { previous });
  assert.equal(again.disagreements, 1);
  assert.deepEqual(again.suspects, [point('A1')]);
  const failed = await boardFromPicture('data:,A', scripted(['?']));
  assert.equal(failed.board, null);
  assert.deepEqual(failed.suspects, []);
});
