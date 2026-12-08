// The experiment for the report/video: how well does the vision model read
// boards on its own, and how much do the symbolic checks add?
//
//   npm run vision:eval                  (needs GEMINI_API_KEY in server/.env)
//   npm run vision:eval -- --mock        (the stand-in model, no key, for trying the script)
//
// Put pairs of files in experiments/vision/:
//   game1.png   a screenshot of a board
//   game1.txt   the right answer: 15 lines of 15 characters, "." empty, "X" black, "O" white
//               (on the site: set the board up on "Next move", then "Copy as text")
// Optional: game1.turned.png, the same picture turned 90° clockwise. Without it,
// on macOS the script makes one with `sips`; elsewhere gate 3 is skipped.
//
// Results are printed and saved to experiments/vision/results.json and results.csv.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';
import { CELLS, cellLabel } from '@gomoku/shared/rules';
import { boardFromPicture, mockModel, parseReading } from '@gomoku/ai/neuro-symbolic';
import type { ModelCall } from '@gomoku/ai/neuro-symbolic';
import { modelFromEnv } from '../src/vision.ts';

const DIR = resolve(import.meta.dirname, '../../experiments/vision');
const MIME: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

const useMock = process.argv.includes('--mock');
const makeModel = (): ModelCall => {
  if (useMock) return mockModel();
  const { model } = modelFromEnv();
  if (!model) {
    console.error('No model: put GEMINI_API_KEY in server/.env, or run with --mock.');
    process.exit(1);
  }
  return model;
};

const dataUrl = (file: string) => `data:${MIME[extname(file).toLowerCase()]};base64,${readFileSync(file).toString('base64')}`;

function parseTruth(file: string): number[] {
  const rows = readFileSync(file, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const r = parseReading(JSON.stringify({ rows }));
  if (!r.ok) throw new Error(`${basename(file)}: ${r.errors.join(' ')}`);
  return r.reading.board;
}

function turnedCopy(file: string): string | null {
  const dot = file.slice(0, -extname(file).length);
  for (const ext of Object.keys(MIME)) if (existsSync(`${dot}.turned${ext}`)) return `${dot}.turned${ext}`;
  if (process.platform !== 'darwin') return null;
  const out = join(mkdtempSync(join(tmpdir(), 'gomoku-')), `turned${extname(file)}`);
  try {
    execFileSync('sips', ['-r', '90', file, '--out', out], { stdio: 'ignore' });
    return out;
  } catch {
    return null;
  }
}

const wrongCells = (a: ArrayLike<number> | null, truth: number[]) => {
  if (!a) return null;
  const out: number[] = [];
  for (let i = 0; i < CELLS; i++) if (a[i] !== truth[i]) out.push(i);
  return out;
};

if (!existsSync(DIR)) { console.error(`No folder ${DIR}`); process.exit(1); }
const pictures = readdirSync(DIR)
  .filter((f) => MIME[extname(f).toLowerCase()] && !f.includes('.turned.'))
  // the sample pair only makes sense with the mock model, which always "sees" that position
  .filter((f) => useMock === f.startsWith('sample-mock'))
  .filter((f) => existsSync(join(DIR, f.slice(0, -extname(f).length) + '.txt')))
  .sort();
if (!pictures.length) { console.error(`No picture + .txt pairs in ${DIR}`); process.exit(1); }

interface Row {
  picture: string;
  firstTryValid: boolean;
  firstTryWrong: number | null;
  tries: number;
  failedGate1: number;
  failedGate2: number;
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
  const turned = turnedCopy(file);
  process.stdout.write(`reading ${pic}${turned ? '' : ' (no turned copy)'}… `);
  const out = await boardFromPicture(dataUrl(file), turned ? dataUrl(turned) : null, makeModel());
  for (const a of [...out.main.attempts, ...(out.check?.attempts ?? [])]) if (a.model) answeredBy.push(a.model);
  const first = parseReading(out.main.attempts[0]?.raw ?? '');
  const firstWrong = wrongCells(first.ok ? first.reading.board : null, truth);
  const finalWrong = wrongCells(out.board, truth);
  const flagged = finalWrong ? finalWrong.filter((c) => out.suspects.includes(c)) : null;
  const missed = finalWrong ? finalWrong.filter((c) => !out.suspects.includes(c)) : null;
  rows.push({
    picture: pic,
    firstTryValid: first.ok,
    firstTryWrong: firstWrong ? firstWrong.length : null,
    tries: out.main.attempts.length,
    failedGate1: out.main.attempts.filter((a) => a.failedGate === 1).length,
    failedGate2: out.main.attempts.filter((a) => a.failedGate === 2).length,
    finalValid: !!out.board,
    finalWrong: finalWrong ? finalWrong.length : null,
    suspects: out.suspects.length,
    wrongFlagged: flagged ? flagged.length : null,
    wrongMissed: missed ? missed.length : null,
    missedPoints: missed ? missed.map(cellLabel).join(' ') : '',
  });
  console.log('done');
}

console.table(rows.map((r) => ({
  picture: r.picture,
  'try 1 shape ok': r.firstTryValid,
  'try 1 wrong points': r.firstTryWrong ?? '-',
  tries: r.tries,
  'gate 1 fails': r.failedGate1,
  'gate 2 fails': r.failedGate2,
  'final ok': r.finalValid,
  'final wrong points': r.finalWrong ?? '-',
  suspects: r.suspects,
  'wrong & flagged': r.wrongFlagged ?? '-',
  'wrong & missed': r.wrongMissed ?? '-',
})));

const n = rows.length;
const sum = (f: (r: Row) => number | null) => rows.reduce((s, r) => s + (f(r) ?? 0), 0);
const exact = (f: (r: Row) => number | null, ok: (r: Row) => boolean) => rows.filter((r) => ok(r) && f(r) === 0).length;
const summary = {
  pictures: n,
  model: useMock ? 'mock' : `${modelFromEnv().kind}: ${modelFromEnv().models.join(' → ')}`,
  modelsThatAnswered: [...new Set(answeredBy)].join(', '),
  firstTryExactBoards: exact((r) => r.firstTryWrong, (r) => r.firstTryValid),
  finalExactBoards: exact((r) => r.finalWrong, (r) => r.finalValid),
  readingsRejectedByGates: sum((r) => r.failedGate1 + r.failedGate2),
  wrongPointsAfterChecks: sum((r) => r.finalWrong),
  wrongPointsFlaggedForAPerson: sum((r) => r.wrongFlagged),
  wrongPointsThatSlipThrough: sum((r) => r.wrongMissed),
};
console.log(summary);

writeFileSync(join(DIR, 'results.json'), JSON.stringify({ summary, rows }, null, 2) + '\n');
const header = Object.keys(rows[0]) as (keyof Row)[];
writeFileSync(join(DIR, 'results.csv'), [header.join(','), ...rows.map((r) => header.map((h) => JSON.stringify(r[h] ?? '')).join(','))].join('\n') + '\n');
console.log(`saved ${join(DIR, 'results.json')} and results.csv`);
