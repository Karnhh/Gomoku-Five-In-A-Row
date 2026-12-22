// The experiment for the report/video: how well does the vision model read
// boards on its own, and how much do the symbolic checks add?
//
//   npm run vision:eval                  (needs GEMINI_API_KEY in server/.env)
//   npm run vision:eval -- --mock        (the stand-in model, no key, for trying the script)
//
//   npm run vision:eval -- --max-calls=6 (stop before the model has been called more than 6 times)
//
// Put pairs of files in experiments/vision/:
//   game1.png   a picture of a board (screenshot or photo)
//   game1.txt   the right answer: 15 lines of 15 characters, "." empty, "X" black, "O" white
//               (on the site: set the board up on Analyze, then Board tools → Copy as text)
//
// Results are printed and saved to experiments/vision/results.json and results.csv.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { CELLS, cellLabel } from '@gomoku/shared/rules';
import { boardFromPicture, mockModel, parseReading, placeStones, rowsToBoard } from '@gomoku/ai/neuro-symbolic';
import type { ModelCall } from '@gomoku/ai/neuro-symbolic';
import { modelFromEnv } from '../src/vision.ts';

const DIR = resolve(import.meta.dirname, '../../experiments/vision');
const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const useMock = process.argv.includes('--mock');
const maxCalls = Number(process.argv.find((a) => a.startsWith('--max-calls='))?.split('=')[1] ?? Infinity);
let calls = 0;
class OutOfCalls extends Error {}

const makeModel = (): ModelCall => {
  let model: ModelCall;
  if (useMock) model = mockModel();
  else {
    const fromEnv = modelFromEnv().model;
    if (!fromEnv) {
      console.error('No model: put GEMINI_API_KEY in server/.env, or run with --mock.');
      process.exit(1);
    }
    model = fromEnv;
  }
  return (messages, format) => {
    if (calls >= maxCalls) throw new OutOfCalls(`stopped: --max-calls=${maxCalls} reached`);
    calls++;
    return model(messages, format);
  };
};

const dataUrl = (file: string) =>
  `data:${MIME[extname(file).toLowerCase()]};base64,${readFileSync(file).toString('base64')}`;

function parseTruth(file: string): number[] {
  const board = rowsToBoard(readFileSync(file, 'utf8').split(/\r?\n/));
  if (!board) throw new Error(`${basename(file)}: must be 15 lines of 15 characters (".", "X", "O")`);
  return board;
}

const wrongCells = (a: ArrayLike<number> | null, truth: number[]) => {
  if (!a) return null;
  const out: number[] = [];
  for (let i = 0; i < CELLS; i++) if (a[i] !== truth[i]) out.push(i);
  return out;
};

if (!existsSync(DIR)) {
  console.error(`No folder ${DIR}`);
  process.exit(1);
}
const pictures = readdirSync(DIR)
  .filter((f) => MIME[extname(f).toLowerCase()])
  // the sample pair only makes sense with the mock model, which always "sees" that position
  .filter((f) => useMock === f.startsWith('sample-mock'))
  .filter((f) => existsSync(join(DIR, f.slice(0, -extname(f).length) + '.txt')))
  .sort();
if (!pictures.length) {
  console.error(`No picture + .txt pairs in ${DIR}`);
  process.exit(1);
}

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

const rows: Row[] = [];
const answeredBy: string[] = [];
for (const pic of pictures) {
  const file = join(DIR, pic);
  const truth = parseTruth(file.slice(0, -extname(file).length) + '.txt');
  process.stdout.write(`reading ${pic}… `);
  let out;
  try {
    out = await boardFromPicture(dataUrl(file), makeModel());
  } catch (e) {
    if (e instanceof OutOfCalls) {
      console.log(e.message);
      break;
    }
    throw e;
  }
  const attempts = out.reading.attempts;
  for (const a of attempts) if (a.model) answeredBy.push(a.model);
  // what the first answer alone would have given, before any check or feedback
  const g1 = parseReading(attempts[0]?.raw ?? '');
  const g2 = g1.ok ? placeStones(g1.reading) : null;
  const firstWrong = wrongCells(g2?.ok ? g2.board : null, truth);
  const finalWrong = wrongCells(out.board, truth);
  const flagged = finalWrong ? finalWrong.filter((c) => out.suspects.includes(c)) : null;
  const missed = finalWrong ? finalWrong.filter((c) => !out.suspects.includes(c)) : null;
  rows.push({
    picture: pic,
    firstTryValid: !!g2?.ok,
    firstTryWrong: firstWrong ? firstWrong.length : null,
    tries: attempts.length,
    failedGate1: attempts.filter((a) => a.failedGate === 1).length,
    failedGate2: attempts.filter((a) => a.failedGate === 2).length,
    failedGate3: attempts.filter((a) => a.failedGate === 3).length,
    finalValid: !!out.board,
    finalWrong: finalWrong ? finalWrong.length : null,
    suspects: out.suspects.length,
    wrongFlagged: flagged ? flagged.length : null,
    wrongMissed: missed ? missed.length : null,
    missedPoints: missed ? missed.map(cellLabel).join(' ') : '',
  });
  console.log('done');
}
if (!rows.length) {
  console.error('No picture was read.');
  process.exit(1);
}

console.table(
  rows.map((r) => ({
    picture: r.picture,
    'try 1 usable': r.firstTryValid,
    'try 1 wrong points': r.firstTryWrong ?? '-',
    tries: r.tries,
    'gate 1 fails': r.failedGate1,
    'gate 2 fails': r.failedGate2,
    'gate 3 fails': r.failedGate3,
    'final ok': r.finalValid,
    'final wrong points': r.finalWrong ?? '-',
    suspects: r.suspects,
    'wrong & flagged': r.wrongFlagged ?? '-',
    'wrong & missed': r.wrongMissed ?? '-',
  })),
);

const n = rows.length;
const sum = (f: (r: Row) => number | null) => rows.reduce((s, r) => s + (f(r) ?? 0), 0);
const exact = (f: (r: Row) => number | null, ok: (r: Row) => boolean) => rows.filter((r) => ok(r) && f(r) === 0).length;
const summary = {
  pictures: n,
  model: useMock ? 'mock' : `${modelFromEnv().kind}: ${modelFromEnv().models.join(' → ')}`,
  modelsThatAnswered: [...new Set(answeredBy)].join(', '),
  firstTryExactBoards: exact(
    (r) => r.firstTryWrong,
    (r) => r.firstTryValid,
  ),
  finalExactBoards: exact(
    (r) => r.finalWrong,
    (r) => r.finalValid,
  ),
  readingsRejectedByGates: sum((r) => r.failedGate1 + r.failedGate2 + r.failedGate3),
  modelCalls: calls,
  wrongPointsAfterChecks: sum((r) => r.finalWrong),
  wrongPointsFlaggedForAPerson: sum((r) => r.wrongFlagged),
  wrongPointsThatSlipThrough: sum((r) => r.wrongMissed),
};
console.log(summary);

writeFileSync(join(DIR, 'results.json'), JSON.stringify({ summary, rows }, null, 2) + '\n');
const header = Object.keys(rows[0]) as (keyof Row)[];
writeFileSync(
  join(DIR, 'results.csv'),
  [header.join(','), ...rows.map((r) => header.map((h) => JSON.stringify(r[h] ?? '')).join(','))].join('\n') + '\n',
);
console.log(`saved ${join(DIR, 'results.json')} and results.csv`);
