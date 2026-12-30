// The experiment for the report/video: how well does the vision model read
// boards on its own, and how much do the symbolic checks add?
//
//   npm run vision:eval                  (needs GEMINI_API_KEY in server/.env)
//   npm run vision:eval -- --mock        (the stand-in model, no key, for trying the script)
//
//   npm run vision:eval -- --max-calls=6 (send at most 6 requests, those to busy models and second tries included)
//
// Put pairs of files in experiments/vision/:
//   game1.png   a picture of a board (screenshot or photo)
//   game1.txt   the right answer: 15 lines of 15 characters, "." empty, "X" black, "O" white
//               (on the site: set the board up on Analyze, then Board tools → Copy as text)
//
// Results are printed and saved to experiments/vision/results.json and results.csv.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { cellLabel } from '@gomoku/shared/rules';
import type { Board } from '@gomoku/shared/rules';
import {
  boardFromPicture,
  compareReadings,
  mockModel,
  parseReading,
  placeStones,
  rowsToBoard,
} from '@gomoku/ai/neuro-symbolic';
import type { Attempt, BoardFromPicture, ModelCall } from '@gomoku/ai/neuro-symbolic';
import { OutOfRequests, RequestBudget } from '../src/requestBudget.ts';
import { modelFromEnv } from '../src/visionModel.ts';

const DIR = resolve(import.meta.dirname, '../../experiments/vision');
const MIME: Readonly<Record<string, string>> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};
const MAX_CALLS = '--max-calls=';

const useMock = process.argv.includes('--mock');
const maxCalls = Number(process.argv.find((arg) => arg.startsWith(MAX_CALLS))?.slice(MAX_CALLS.length) ?? Infinity);

/** What one picture gave: the first answer alone, then the reading after checks and feedback. */
interface Row {
  picture: string;
  firstTryValid: boolean;
  firstTryWrong: number | null;
  tries: number;
  failedGate1: number;
  failedGate2: number;
  failedGate3: number;
  finalValid: boolean;
  finalWrong: number | null;
  suspects: number;
  wrongFlagged: number | null;
  wrongMissed: number | null;
  missedPoints: string;
}

/** Ends the script with a reason. */
function stop(reason: string): never {
  console.error(reason);
  process.exit(1);
}

/** The model for one picture: a fresh one each time, as the stand-in model counts its tries. */
function modelWithin(budget: RequestBudget): ModelCall {
  if (useMock) {
    const answer = mockModel();
    // it answers without a request, and is counted as if it needed one
    return (...question) => {
      budget.spend();
      return answer(...question);
    };
  }
  const { model } = modelFromEnv(process.env, { fetchImpl: budget.fetch });
  return model ?? stop('No model: put GEMINI_API_KEY in server/.env, or run with --mock.');
}

const withoutExtension = (file: string) => file.slice(0, -extname(file).length);
const typeOf = (file: string): string | undefined => MIME[extname(file).toLowerCase()];
const dataUrl = (file: string) => `data:${typeOf(file)};base64,${readFileSync(file).toString('base64')}`;

/** The right answer that comes with a picture. */
function readTruth(file: string): number[] {
  const board = rowsToBoard(readFileSync(file, 'utf8').split(/\r?\n/));
  return board ?? stop(`${basename(file)}: must be 15 lines of 15 characters (".", "X", "O")`);
}

/** The pictures that come with a right answer. */
function picturePairs(): string[] {
  if (!existsSync(DIR)) stop(`No folder ${DIR}`);
  const pictures = readdirSync(DIR)
    .filter((file) => typeOf(file))
    // the sample pair only makes sense with the mock model, which always "sees" that position
    .filter((file) => useMock === file.startsWith('sample-mock'))
    .filter((file) => existsSync(join(DIR, `${withoutExtension(file)}.txt`)))
    .sort();
  return pictures.length ? pictures : stop(`No picture + .txt pairs in ${DIR}`);
}

/** What the first answer alone would have given, before any check or feedback. */
function firstBoard(attempts: readonly Attempt[]): Board | null {
  const shape = parseReading(attempts[0]?.raw ?? '');
  const placed = shape.ok ? placeStones(shape.reading) : null;
  return placed?.ok ? placed.board : null;
}

/** Compares a reading with the right answer. */
function rowFor(picture: string, truth: Board, { board, suspects, reading }: BoardFromPicture): Row {
  const { attempts } = reading;
  const first = firstBoard(attempts);
  const wrong = board && compareReadings(board, truth);
  const missed = wrong?.filter((cell) => !suspects.includes(cell)) ?? null;
  const failures = (gate: number) => attempts.filter((attempt) => attempt.failedGate === gate).length;
  return {
    picture,
    firstTryValid: first !== null,
    firstTryWrong: first && compareReadings(first, truth).length,
    tries: attempts.length,
    failedGate1: failures(1),
    failedGate2: failures(2),
    failedGate3: failures(3),
    finalValid: board !== null,
    finalWrong: wrong?.length ?? null,
    suspects: suspects.length,
    wrongFlagged: wrong && missed && wrong.length - missed.length,
    wrongMissed: missed?.length ?? null,
    missedPoints: (missed ?? []).map(cellLabel).join(' '),
  };
}

/** Reads the pictures one after the other, until there are no more or the requests are used up. */
async function readPictures(budget: RequestBudget): Promise<{ rows: Row[]; answeredBy: Set<string> }> {
  const rows: Row[] = [];
  const answeredBy = new Set<string>();
  try {
    for (const picture of picturePairs()) {
      const file = join(DIR, picture);
      const truth = readTruth(`${withoutExtension(file)}.txt`);
      process.stdout.write(`reading ${picture}… `);
      const result = await boardFromPicture(dataUrl(file), modelWithin(budget), { signal: budget.signal });
      result.reading.attempts.forEach(({ model: name }) => name && answeredBy.add(name));
      rows.push(rowFor(picture, truth, result));
      console.log('done');
    }
  } catch (error) {
    if (!(error instanceof OutOfRequests)) throw error;
    console.log(error.message);
  }
  return { rows, answeredBy };
}

const NONE = '-';

/** A row as it is printed. */
const tableRow = (row: Row) => ({
  picture: row.picture,
  'try 1 usable': row.firstTryValid,
  'try 1 wrong points': row.firstTryWrong ?? NONE,
  tries: row.tries,
  'gate 1 fails': row.failedGate1,
  'gate 2 fails': row.failedGate2,
  'gate 3 fails': row.failedGate3,
  'final ok': row.finalValid,
  'final wrong points': row.finalWrong ?? NONE,
  suspects: row.suspects,
  'wrong & flagged': row.wrongFlagged ?? NONE,
  'wrong & missed': row.wrongMissed ?? NONE,
});

/** The totals over all pictures. */
function summaryOf(rows: readonly Row[], answeredBy: ReadonlySet<string>, requestsSent: number) {
  const sum = (count: (row: Row) => number | null) => rows.reduce((total, row) => total + (count(row) ?? 0), 0);
  const { kind, models } = modelFromEnv();
  return {
    pictures: rows.length,
    model: useMock ? 'mock' : `${kind}: ${models.join(' → ')}`,
    modelsThatAnswered: [...answeredBy].join(', '),
    firstTryExactBoards: rows.filter((row) => row.firstTryWrong === 0).length,
    finalExactBoards: rows.filter((row) => row.finalWrong === 0).length,
    readingsRejectedByGates: sum((row) => row.failedGate1 + row.failedGate2 + row.failedGate3),
    // an answer is one reading of a picture; it can take several requests while models are busy
    answersFromTheModel: sum((row) => row.tries),
    requestsSent,
    wrongPointsAfterChecks: sum((row) => row.finalWrong),
    wrongPointsFlaggedForAPerson: sum((row) => row.wrongFlagged),
    wrongPointsThatSlipThrough: sum((row) => row.wrongMissed),
  };
}

/** The rows as comma-separated text, under the names of their columns. */
const csv = (rows: readonly Row[]): string =>
  [Object.keys(rows[0]), ...rows.map((row) => Object.values(row).map((value) => JSON.stringify(value ?? '')))]
    .map((line) => `${line.join(',')}\n`)
    .join('');

if (!(maxCalls > 0)) stop(`${MAX_CALLS} needs a number above 0`);
const budget = new RequestBudget(maxCalls);
const { rows, answeredBy } = await readPictures(budget);
if (!rows.length) stop('No picture was read.');
console.table(rows.map(tableRow));
const summary = summaryOf(rows, answeredBy, budget.sent);
console.log(summary);
writeFileSync(join(DIR, 'results.json'), `${JSON.stringify({ summary, rows }, null, 2)}\n`);
writeFileSync(join(DIR, 'results.csv'), csv(rows));
console.log(`saved ${join(DIR, 'results.json')} and results.csv`);
