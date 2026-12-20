// The interactive figures of the Theory page: candidate moves, Eval, move
// ordering, iterative deepening, the board-reading pipeline step by step, and
// the architecture diagram of the board reader. Each runs the real engine or
// the real neuro-symbolic code (with the stand-in model), not a copy.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CELLS, cellLabel, findWinner, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from './Board.tsx';
import { fmtScore } from './SubTreeView.tsx';
import { EngineClient } from '../ai-worker/client.ts';
import { EVAL_WEIGHTS, evalBreakdown } from '@gomoku/ai/game-playing';
import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';
import {
  MAX_OFFSET,
  MOCK_BOARD,
  MOCK_CORNERS,
  SUSPECT_OFFSET,
  boardFromPicture,
  gridToPicture,
  mockModel,
  parseReading,
  pictureToGrid,
} from '@gomoku/ai/neuro-symbolic';
import type { Attempt, BoardFromPicture, Corners, Point } from '@gomoku/ai/neuro-symbolic';
import { SAMPLE, setupBoard } from '../data/positions.ts';
import { useLang } from '../i18n.tsx';

const sample = setupBoard(SAMPLE);

/** An engine worker for one widget, made on first use and stopped when the widget goes away. */
function useEngine() {
  const ref = useRef<EngineClient | null>(null);
  useEffect(() => () => ref.current?.cancel(), []);
  return () => (ref.current ??= new EngineClient());
}

/** Shows which empty points the search will even consider. */
export function CandidateDemo() {
  const { t } = useLang();
  const { candidates } = useMemo(() => evalBreakdown(sample, SAMPLE.turn), []);
  const stones = sample.filter(Boolean).length;
  return (
    <div className="widget two-col">
      <Board board={sample} dots={candidates} coords={false} label={t('ตาที่พิจารณา', 'Candidate moves')} />
      <div>
        <div className="big-compare">
          <div>
            <span className="num">{CELLS - stones}</span>
            <span className="lbl">{t('ช่องว่างทั้งหมด', 'empty points')}</span>
          </div>
          <span className="arrow">→</span>
          <div>
            <span className="num accent">{candidates.length}</span>
            <span className="lbl">{t('ช่องที่อยู่ห่างหมากไม่เกิน 2 ช่อง', 'within 2 steps of a stone')}</span>
          </div>
        </div>
        <p className="muted">
          {t(
            'จุดสีแดงอิฐคือตาที่ตัวคำนวณพิจารณา ช่องที่อยู่ไกลจากหมากทุกตัวแทบไม่มีผลกับเกม จึงตัดทิ้งได้ จากนั้นจัดอันดับด้วยคะแนนแบบเร็ว แล้วเก็บไว้แค่ 10–14 ตาแรกต่อ node',
            'Brick-red dots are the moves the engine considers. Points far from every stone hardly matter, so they are dropped. The rest are ranked with a quick score and only the top 10–14 per node are kept.',
          )}
        </p>
        <p className="muted small">
          {t(
            'ข้อแลกเปลี่ยน: ถ้าตาที่ดีที่สุดอยู่นอกรายการนี้ ตัวคำนวณจะมองไม่เห็น นี่คือเหตุผลหนึ่งที่ผลลัพธ์เป็นแค่การประเมิน',
            'The trade-off: if the best move is outside this list the engine never sees it. That is one reason the result is only an estimate.',
          )}
        </p>
      </div>
    </div>
  );
}

/** Click to add stones and watch the feature counts and Eval change. */
export function EvalDemo() {
  const { t } = useLang();
  const [extra, setExtra] = useState<{ cell: number; color: Player }[]>([]);
  const board = useMemo(() => {
    const b = [...sample];
    for (const s of extra) b[s.cell] = s.color;
    return b;
  }, [extra]);
  const turn: Player = extra.length % 2 === 0 ? SAMPLE.turn : other(SAMPLE.turn);
  const done = !!findWinner(board);
  const e = useMemo(() => evalBreakdown(board, 1), [board]);
  const sum = (f: number[]) => [1, 2, 3, 4].reduce((s, k) => s + f[k] * EVAL_WEIGHTS[k], 0);
  const total = sum(e.black) - sum(e.white);
  return (
    <div className="widget two-col">
      <div>
        <Board
          board={board}
          onPlay={done ? undefined : (cell) => setExtra([...extra, { cell, color: turn }])}
          lastMove={extra[extra.length - 1]?.cell ?? null}
          winLine={findWinner(board)?.line}
          coords={false}
        />
        <div className="widget-controls">
          <button className="btn" onClick={() => setExtra(extra.slice(0, -1))} disabled={!extra.length}>
            {t('ย้อนตา', 'Undo')}
          </button>
          <button className="btn" onClick={() => setExtra([])} disabled={!extra.length}>
            {t('เริ่มใหม่', 'Reset')}
          </button>
          <span className="muted small">
            {t('คลิกกระดานเพื่อวางหมากแล้วดูค่าเปลี่ยน', 'Click the board to add stones and watch the numbers change')}
          </span>
        </div>
      </div>
      <div>
        <table className="data-table">
          <thead>
            <tr>
              <th>
                {t(
                  'feature: แนว 5 ช่องที่มีหมากเรา k ตัว และไม่มีหมากอีกฝ่าย',
                  'feature: lines of five with k own stones and no enemy stone',
                )}
              </th>
              <th>w</th>
              <th>{t('ดำ', 'Black')}</th>
              <th>{t('ขาว', 'White')}</th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4].map((k) => (
              <tr key={k}>
                <td>k = {k}</td>
                <td className="mono">{EVAL_WEIGHTS[k]}</td>
                <td className="mono">{e.black[k]}</td>
                <td className="mono">{e.white[k]}</td>
              </tr>
            ))}
            <tr className="total">
              <td>{t('ผลรวมถ่วงน้ำหนัก', 'Weighted sum')}</td>
              <td />
              <td className="mono">{sum(e.black)}</td>
              <td className="mono">{sum(e.white)}</td>
            </tr>
          </tbody>
        </table>
        <div className="eval-total">
          Eval ({t('มุมมองฝ่ายดำ', 'Black’s view')}) = {sum(e.black)} − {sum(e.white)} ={' '}
          <b className="mono">{fmtScore(total)}</b>
        </div>
        <p className="muted small">
          {t(
            'สี่เปิดนับได้ 2 แนว (k = 4 สองครั้ง) ส่วนสี่ปิดนับได้แนวเดียว สามเปิดก็อยู่ในแนว 5 ช่องได้มากกว่าสามปิด ฟังก์ชันจึงแยกรูปแบบเปิดกับปิดได้เองโดยไม่ต้องเขียนกฎแยก',
            'An open four counts twice (two lines with k = 4) while a blocked four counts once, and an open three sits in more lines of five than a closed one. So the function tells open from closed shapes without a separate rule for each.',
          )}
        </p>
      </div>
    </div>
  );
}

/** One line of the move-ordering table: a search setting and its result (null until it has run). */
interface BenchRow {
  key: string;
  res: SearchResult | null;
}

/** Same position, same depth, same candidate set: only pruning and order change. */
export function OrderingBench() {
  const { t, num } = useLang();
  const getEngine = useEngine();
  const [depth, setDepth] = useState(4);
  const [rows, setRows] = useState<BenchRow[] | null>(null);
  const [busy, setBusy] = useState(false);

  const variants: [string, string, Partial<SearchOptions>][] = [
    ['mm', t('Minimax ไม่ตัดกิ่ง', 'Minimax, no pruning'), { alphaBeta: false }],
    ['worst', t('α–β ลองตาแย่ก่อน', 'α–β, worst moves first'), { order: 'worst' }],
    ['index', t('α–β เรียงตามตำแหน่งบนกระดาน', 'α–β, board order'), { order: 'index' }],
    ['best', t('α–β ลองตาดีก่อน (move ordering)', 'α–β, best moves first (move ordering)'), { order: 'best' }],
  ];
  async function run() {
    const eng = getEngine();
    eng.cancel();
    setBusy(true);
    const base: Partial<SearchOptions> = {
      timeMs: Infinity,
      minDepth: depth,
      maxDepth: depth,
      width: 8,
      rootWidth: 8,
      exactRoot: false,
    };
    const out: BenchRow[] = variants.map(([key]) => ({ key, res: null }));
    setRows([...out]);
    for (let i = 0; i < variants.length; i++) {
      out[i] = { ...out[i], res: await eng.run(sample, SAMPLE.turn, { ...base, ...variants[i][2] }) };
      setRows([...out]);
    }
    setBusy(false);
  }

  const max = Math.max(1, ...(rows ?? []).map((r) => r.res?.nodes ?? 0));
  return (
    <div className="widget">
      <div className="widget-controls">
        <span className="field-label">{t('ความลึก', 'Depth')}</span>
        <div className="seg small" role="group" aria-label={t('ความลึก', 'Depth')}>
          {[3, 4, 5].map((d) => (
            <button
              key={d}
              aria-pressed={depth === d}
              onClick={() => {
                setDepth(d);
                setRows(null);
              }}
            >
              {d}
            </button>
          ))}
        </div>
        <button className="btn primary" onClick={run} disabled={busy}>
          {busy ? t('กำลังรัน…', 'Running…') : t('รันการทดลอง', 'Run the experiment')}
        </button>
        <span className="muted small">
          {t('ตำแหน่งตัวอย่างด้านบน · 8 ตาต่อ node', 'the sample position above · 8 moves per node')}
        </span>
      </div>
      {rows && (
        <table className="data-table bench">
          <thead>
            <tr>
              <th>{t('วิธี', 'Method')}</th>
              <th>{t('node ที่ค้น', 'Nodes searched')}</th>
              <th />
              <th>{t('ค่าที่ได้', 'Value')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>{variants.find(([key]) => key === r.key)?.[1]}</td>
                <td className="mono">{r.res ? num(r.res.nodes) : '…'}</td>
                <td className="bar-cell">
                  <div className="bar">
                    <i style={{ transform: `scaleX(${r.res ? Math.max(0.01, r.res.nodes / max) : 0})` }} />
                  </div>
                </td>
                <td className="mono">{r.res ? fmtScore(r.res.score, t) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows?.every((r) => r.res) && (
        <p className="muted small">
          {t(
            'ทุกวิธีได้ค่าเท่ากัน เพราะการตัดกิ่งไม่เปลี่ยนคำตอบ ต่างกันแค่ปริมาณงาน ยิ่งลองตาดีก่อน ยิ่งตัดได้มาก',
            'Every method returns the same value, because pruning never changes the answer. Only the amount of work differs: the better the first moves tried, the more gets pruned.',
          )}
        </p>
      )}
    </div>
  );
}

/** Runs the real engine for one second and lists what each iteration cost. */
export function DeepeningDemo() {
  const { t, num } = useLang();
  const getEngine = useEngine();
  const [res, setRes] = useState<SearchResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    const eng = getEngine();
    eng.cancel();
    setRes(null);
    setBusy(true);
    const r = await eng.run(sample, SAMPLE.turn, { timeMs: 1000, maxDepth: 12 }, setRes);
    setRes(r);
    setBusy(false);
  }

  return (
    <div className="widget">
      <div className="widget-controls">
        <button className="btn primary" onClick={run} disabled={busy}>
          {busy ? t('กำลังคิด…', 'Thinking…') : t('ให้คิด 1 วินาที', 'Think for 1 second')}
        </button>
        <span className="muted small">{t('ตำแหน่งตัวอย่างเดิม ฝ่ายดำเดิน', 'the same sample position, Black to move')}</span>
      </div>
      {res && (
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('ความลึก', 'Depth')}</th>
              <th>{t('node สะสม', 'Nodes so far')}</th>
              <th>{t('เวลาสะสม (ms)', 'Time so far (ms)')}</th>
              <th>{t('ตาที่ดีที่สุด', 'Best move')}</th>
              <th>{t('คะแนน', 'Score')}</th>
            </tr>
          </thead>
          <tbody>
            {res.iterations.map((it) => (
              <tr key={it.depth}>
                <td className="mono">{it.depth}</td>
                <td className="mono">{num(it.nodes)}</td>
                <td className="mono">{Math.round(it.timeMs)}</td>
                <td className="mono">{cellLabel(it.best)}</td>
                <td className="mono">{fmtScore(it.score, t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {res && !busy && (
        <p className="muted small">
          {t(
            `หมดเวลาระหว่างค้นชั้นที่ ${res.depth + 1} จึงใช้คำตอบของชั้นที่ ${res.depth} ซึ่งค้นเสร็จสมบูรณ์แล้ว งานของชั้นตื้น ๆ รวมกันยังน้อยกว่าชั้นสุดท้ายชั้นเดียว`,
            `Time ran out during depth ${res.depth + 1}, so the answer from depth ${res.depth}, which finished, is used. All the shallow iterations together cost less than the last one alone.`,
          )}
        </p>
      )}
    </div>
  );
}

/** One of the model's answers, laid out for drawing: the grid its corners give and where each stone lands. */
function readTry(a: Attempt) {
  const g1 = parseReading(a.raw);
  if (!g1.ok) return null;
  const { corners, black, white } = g1.reading;
  const toGrid = pictureToGrid(corners);
  const stones = [
    ...black.map((p) => ({ p, color: 1 as Player })),
    ...white.map((p) => ({ p, color: 2 as Player })),
  ].map((s) => {
    const [gx, gy] = toGrid(s.p);
    const col = Math.round(gx);
    const row = Math.round(gy);
    const inside = col >= 0 && col < 15 && row >= 0 && row < 15;
    return { ...s, cell: inside ? row * 15 + col : -1, offset: Math.hypot(gx - col, gy - row) };
  });
  return { corners, stones };
}

/** A made-up photo of a board, taken a little from the side, with an overlay of what the model pointed at. */
function DemoPicture({
  overlay,
  label,
}: {
  overlay: {
    corners: Corners;
    stones: { p: Point; color: Player }[];
    bad: Point[];
    suspect: Point[];
    missing: number[];
  } | null;
  label: string;
}) {
  const photo = gridToPicture(MOCK_CORNERS);
  const xy = ([y, x]: Point) => [x, y] as const;
  const [ax, ay] = xy(photo(0, 0));
  const [bx, by] = xy(photo(1, 0));
  const square = Math.hypot(bx - ax, by - ay);
  const edge = [photo(-0.8, -0.8), photo(14.8, -0.8), photo(14.8, 14.8), photo(-0.8, 14.8)]
    .map((p) => xy(p).join(','))
    .join(' ');
  const lines = (at: (c: number, r: number) => Point, cls: string) =>
    Array.from({ length: 15 }, (_, i) => {
      const [x1, y1] = xy(at(0, i));
      const [x2, y2] = xy(at(14, i));
      const [x3, y3] = xy(at(i, 0));
      const [x4, y4] = xy(at(i, 14));
      return (
        <g key={cls + i} className={cls}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} />
          <line x1={x3} y1={y3} x2={x4} y2={y4} />
        </g>
      );
    });
  const model = overlay ? gridToPicture(overlay.corners) : null;
  return (
    <svg className="ns-demo-pic" viewBox="0 0 1000 1000" role="img" aria-label={label}>
      <rect className="table" width="1000" height="1000" />
      <polygon className="wood" points={edge} />
      {lines(photo, 'pline')}
      {MOCK_BOARD.map((v, cell) => {
        if (!v) return null;
        const [x, y] = xy(photo(cell % 15, Math.floor(cell / 15)));
        return (
          <circle key={cell} className={v === 1 ? 'pstone black' : 'pstone white'} cx={x} cy={y} r={square * 0.43} />
        );
      })}
      {overlay && model && (
        <g>
          {lines(model, 'grid')}
          {Object.values(overlay.corners).map((p, i) => {
            const [x, y] = xy(p);
            return <rect key={i} className="corner" x={x - 9} y={y - 9} width="18" height="18" />;
          })}
          {overlay.missing.map((cell) => {
            const [x, y] = xy(photo(cell % 15, Math.floor(cell / 15)));
            return <circle key={'m' + cell} className="bad dashed" cx={x} cy={y} r={square * 0.75} />;
          })}
          {overlay.stones.map((s, i) => {
            const [x, y] = xy(s.p);
            return (
              <circle key={i} className={s.color === 1 ? 'pt black' : 'pt white'} cx={x} cy={y} r={square * 0.17} />
            );
          })}
          {overlay.bad.map((p, i) => {
            const [x, y] = xy(p);
            return <circle key={'b' + i} className="bad" cx={x} cy={y} r={square * 0.75} />;
          })}
          {overlay.suspect.map((p, i) => {
            const [x, y] = xy(p);
            return <circle key={'s' + i} className="sus" cx={x} cy={y} r={square * 0.75} />;
          })}
        </g>
      )}
    </svg>
  );
}

/**
 * The board-reading pipeline, one step at a time. The model is the stand-in from
 * ai/neuro-symbolic/mock.ts, so nothing is sent anywhere; the gates are the same
 * code that checks real readings.
 */
export function NeuroDemo() {
  const { t } = useLang();
  const [run, setRun] = useState<BoardFromPicture | null>(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    let live = true;
    boardFromPicture('demo', mockModel()).then((r) => {
      if (live) setRun(r);
    });
    return () => {
      live = false;
    };
  }, []);
  if (!run)
    return (
      <div className="widget">
        <p className="muted">{t('กำลังเตรียมเดโม…', 'Getting the demo ready…')}</p>
      </div>
    );

  const tries = run.reading.attempts;
  const last = tries.length + 1; // 0: the picture · 1..n: each try · n+1: the board as read
  const count = (b: ArrayLike<number>, v: number) => Array.from(b).filter((x) => x === v).length;
  const colorName = (c: Player) => (c === 1 ? t('ดำ', 'black') : t('ขาว', 'white'));
  const gateNames = [
    t('ด่าน 1 รูปแบบคำตอบ', 'Gate 1 answer format'),
    t('ด่าน 2 เรขาคณิต', 'Gate 2 geometry'),
    t('ด่าน 3 กติกา', 'Gate 3 rules'),
  ];

  let picture = (
    <DemoPicture
      overlay={null}
      label={t('รูปจำลองของกระดานที่ถ่ายเอียง', 'A made-up photo of a board, taken at an angle')}
    />
  );
  let gates: ('pass' | 'fail' | 'skip')[] | null = null;
  let msg: string;
  let feedback: string | null = null;

  if (step === 0) {
    msg = t(
      `รูปจำลองของกระดานที่ถ่ายเอียงเล็กน้อย มีหมากดำ ${count(MOCK_BOARD, 1)} ขาว ${count(MOCK_BOARD, 2)} เม็ด กด "ถัดไป" เพื่อส่งให้โมเดลอ่าน`,
      `A made-up photo of a board, taken slightly from the side, with ${count(MOCK_BOARD, 1)} black and ${count(MOCK_BOARD, 2)} white stones. Press "Next" to send it to the model.`,
    );
  } else if (step <= tries.length) {
    const a = tries[step - 1];
    const read = readTry(a);
    const failed = a.failedGate;
    gates = [1, 2, 3].map((g) => (failed === null || g < failed ? 'pass' : g === failed ? 'fail' : 'skip'));
    feedback = a.feedback;
    const far = read?.stones.filter((s) => s.offset > MAX_OFFSET) ?? [];
    const near = read?.stones.filter((s) => s.offset > SUSPECT_OFFSET && s.offset <= MAX_OFFSET) ?? [];
    const seen = new Set(read?.stones.map((s) => s.cell));
    const missing =
      failed === 3 ? MOCK_BOARD.map((v, cell) => (v && !seen.has(cell) ? cell : -1)).filter((c) => c >= 0) : [];
    if (read) {
      picture = (
        <DemoPicture
          overlay={{
            corners: read.corners,
            stones: read.stones,
            bad: failed === 2 ? far.map((s) => s.p) : [],
            suspect: failed === null ? near.map((s) => s.p) : [],
            missing,
          }}
          label={t(`คำตอบครั้งที่ ${step} ของโมเดล วาดทับบนรูป`, `The model's answer ${step}, drawn over the picture`)}
        />
      );
    }
    const intro = t(
      `ครั้งที่ ${step}: โมเดลระบุตำแหน่งมุมตาราง 4 มุม (สี่เหลี่ยมสีฟ้า) และหมาก ${read?.stones.length ?? 0} เม็ด (จุดเล็ก) จาก 4 มุมนั้น homography คำนวณเส้นตาราง (สีฟ้า) แล้ววางหมากแต่ละเม็ดลงจุดตัดที่ใกล้ที่สุด`,
      `Try ${step}: the model points at the 4 grid corners (blue squares) and at ${read?.stones.length ?? 0} stones (small dots). From those corners a homography works out the grid lines (blue), and each stone goes to its nearest intersection.`,
    );
    if (failed === 2 && far.length) {
      const s = far[0];
      msg = `${intro} ${t(
        `แต่หมาก${colorName(s.color)}ในวงแดงอยู่กึ่งกลางระหว่างสองจุดตัด ห่างจุดที่ใกล้ที่สุด ${s.offset.toFixed(2)} ช่อง (เกณฑ์ไม่เกิน ${MAX_OFFSET}) หมากจริงวางบนจุดตัดเสมอ คำตอบนี้จึงผิดแน่ ระบบไม่เดาเองว่าควรเป็นจุดไหน แต่ส่งเหตุผลกลับให้โมเดลดูรูปใหม่`,
        `But the ${colorName(s.color)} stone in the red ring is halfway between two intersections, ${s.offset.toFixed(2)} of a square from the nearest (the limit is ${MAX_OFFSET}). Real stones always sit on an intersection, so this answer is certainly wrong. The system does not guess where it should be; it sends the reason back and the model looks again.`,
      )}`;
    } else if (failed === 3 && read) {
      const b = read.stones.filter((s) => s.color === 1).length;
      const w = read.stones.length - b;
      msg = `${intro} ${t(
        `เรขาคณิตผ่านแล้ว แต่นับได้ดำ ${b} ขาว ${w} ซึ่งเป็นไปไม่ได้ เพราะดำเดินก่อนและผลัดกันเดิน ดำจึงต้องเท่ากับขาวหรือมากกว่า 1 เม็ด ด่านนี้รู้ว่าผิดแน่ แต่ไม่รู้ว่าเม็ดไหนหาย${missing.length ? ` (เดโมนี้รู้คำตอบ จึงวงประสีแดงไว้ให้ดูที่ ${missing.map(cellLabel).join(', ')})` : ''}`,
        `The geometry passes, but it counts ${b} black and ${w} white, which is impossible: black moves first and the players alternate, so black has as many stones as white or one more. This gate knows the answer is wrong but not which stone is missing${missing.length ? ` (the demo knows the answer, so it marks ${missing.map(cellLabel).join(', ')} with a dashed red ring)` : ''}.`,
      )}`;
    } else if (failed === null) {
      msg = `${intro} ${t(
        `ผ่านครบ 3 ด่าน${near.length ? ` มี ${near.length} เม็ด (วงส้ม) ที่ห่างจุดตัด ${near.map((s) => s.offset.toFixed(2)).join(', ')} ช่อง เกิน ${SUSPECT_OFFSET} แต่ไม่เกิน ${MAX_OFFSET} จึงยอมรับ แต่วงไว้ให้คนตรวจ` : ''}`,
        `It passes all 3 gates.${near.length ? ` ${near.length} stone (orange ring) is ${near.map((s) => s.offset.toFixed(2)).join(', ')} of a square from its intersection: more than ${SUSPECT_OFFSET} but within ${MAX_OFFSET}, so it is accepted but marked for a person to check.` : ''}`,
      )}`;
    } else {
      msg = `${intro} ${t(`ไม่ผ่าน${gateNames[(failed ?? 1) - 1]}`, `It fails ${gateNames[(failed ?? 1) - 1]}.`)}`;
    }
  } else {
    const same = run.board !== null && run.board.every((v, i) => v === MOCK_BOARD[i]);
    picture = run.board ? (
      <Board
        board={run.board}
        marks={run.suspects.map((cell) => ({ cell, kind: 'suspect' as const }))}
        coords
        label={t('กระดานที่อ่านได้', 'The board as read')}
      />
    ) : (
      picture
    );
    msg = t(
      `กระดานที่อ่านได้ มองจากด้านบน${same ? ' ตรงกับรูปทุกจุด' : ''} จุดวงส้มคือจุดที่ควรตรวจ คนดูเทียบกับรูปและแก้ได้ก่อนกด "ใช้กระดานนี้" จากนั้น engine ในข้อ 2–8 เป็นผู้เลือกตาที่แนะนำ โมเดลไม่ได้เลือกตาเดิน`,
      `The board as read, seen from above${same ? '; it matches the picture at every point' : ''}. Orange rings mark points to check: a person compares them with the picture and can fix them before pressing "Use this board". Then the engine from sections 2–8 chooses the move; the model never does.`,
    );
  }

  return (
    <div className="widget">
      <div className="ns-demo">
        <div className="ns-demo-left">
          {picture}
          {step > 0 && step <= tries.length && (
            <p className="ns-legend muted small">
              {t(
                'ภาพใหญ่ = หมากในรูป · จุดเล็ก = ตำแหน่งที่โมเดลระบุ · เส้นฟ้า = ตารางที่คำนวณจาก 4 มุม',
                'Big = stones in the picture · small dots = where the model pointed · blue lines = the grid worked out from the 4 corners',
              )}
            </p>
          )}
        </div>
        <div className="ns-demo-right">
          {gates && (
            <div className="gate-row">
              {gates.map((g, i) => (
                <span key={i} className={`gate-chip ${g}`}>
                  {g === 'pass' ? '✓' : g === 'fail' ? '✗' : '–'} {gateNames[i]}
                </span>
              ))}
            </div>
          )}
          <p className="step-msg" aria-live="polite">
            {msg}
          </p>
          {feedback && (
            <div className="ns-feedback">
              <span className="muted small">
                {t('ข้อความที่ส่งกลับให้โมเดล (เป็นภาษาอังกฤษ เพราะโมเดลอ่านโดยตรง)', 'The text sent back to the model')}
              </span>
              <pre className="code small">{feedback}</pre>
            </div>
          )}
        </div>
      </div>
      <div className="widget-controls">
        <button className="btn" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
          {t('← ก่อนหน้า', '← Back')}
        </button>
        <button className="btn primary" onClick={() => setStep(Math.min(last, step + 1))} disabled={step >= last}>
          {t('ถัดไป →', 'Next →')}
        </button>
        <button className="btn" onClick={() => setStep(0)} disabled={step === 0}>
          {t('เริ่มใหม่', 'Restart')}
        </button>
        <span className="muted small">{t(`ขั้นที่ ${step} จาก ${last}`, `Step ${step} of ${last}`)}</span>
      </div>
    </div>
  );
}

// ── Architecture of the board reader: what runs where ──────────────────────
//
// Boxes with icons and short names; the details open in a panel below when a
// box is hovered, tapped or reached by the play-through. "Watch it work" sends
// a ring through the pipeline along the same three tries as the stand-in model
// (gate 2 fails, then gate 3, then everything passes).
//
// Smooth on 60, 120 Hz or faster screens: React only renders when the step
// changes (about once a second); the ring itself moves by a CSS transition of
// `transform`, and every other effect animates only `transform` or `opacity`,
// which the GPU runs at the screen's own rate. The play-through pauses when the
// diagram scrolls out of view, and reduced-motion settings turn the movement
// into jumps (see the prefers-reduced-motion rule in styles.css).

/** A text as [Thai, English]. */
type TH_EN = [string, string];
/** The boxes of the diagram. */
type ArchId =
  | 'picture'
  | 'shrink'
  | 'post'
  | 'point'
  | 'gate1'
  | 'homography'
  | 'gate2'
  | 'gate3'
  | 'feedback'
  | 'result'
  | 'confirm'
  | 'reread'
  | 'engine'
  | 'move';
/** Color family of a box: the model, the symbolic checks, the person, the feedback loop, or neither. */
type ArchTone = 'neural' | 'sym' | 'person' | 'loop' | 'plain';
/** A gate's verdict during the play-through. */
type ArchMark = 'pass' | 'fail' | 'warn';
/** Where a box's work runs. */
type ArchWhere = 'browser' | 'server' | 'google';
type IconName =
  | 'picture'
  | 'shrink'
  | 'send'
  | 'eye'
  | 'braces'
  | 'grid'
  | 'target'
  | 'scale'
  | 'loop'
  | 'person'
  | 'tree'
  | 'star'
  | 'crop'
  | 'browser'
  | 'server'
  | 'key';

const ICON: Record<IconName, ReactNode> = {
  picture: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 18 5-5 3 3 3-3 5 5" />
    </>
  ),
  shrink: <path d="M4 14h6v6M20 10h-6V4M10 14l-6 6M14 10l6-6" />,
  send: <path d="M12 4v15M6.5 13.5 12 19l5.5-5.5" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  braces: (
    <path d="M9 4H8a2 2 0 0 0-2 2v3.5A2.5 2.5 0 0 1 3.5 12 2.5 2.5 0 0 1 6 14.5V18a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v3.5a2.5 2.5 0 0 0 2.5 2.5 2.5 2.5 0 0 0-2.5 2.5V18a2 2 0 0 1-2 2h-1" />
  ),
  grid: (
    <>
      <path d="M7 5h10l4 14H3L7 5Z" />
      <path d="M5 12h14M10.3 5 9 19M13.7 5 15 19" />
    </>
  ),
  target: (
    <>
      <path d="M3 8h18M3 16h18M8 3v18M16 3v18" opacity="0.4" />
      <circle cx="16" cy="16" r="3.2" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M8 20h8M5 7h14" />
      <path d="m5 7-3 6a3 3 0 0 0 6 0L5 7ZM19 7l-3 6a3 3 0 0 0 6 0l-3-6Z" />
    </>
  ),
  loop: (
    <>
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v5h-5" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  tree: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5.5" cy="18" r="2" />
      <circle cx="12" cy="18" r="2" />
      <circle cx="18.5" cy="18" r="2" />
      <path d="M12 7v9M11 8.7 6.5 16M13 8.7l4.5 7.3" />
    </>
  ),
  star: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m12 7.8 1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4L12 7.8Z" />
    </>
  ),
  crop: (
    <>
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M2 6h14a2 2 0 0 1 2 2v14" />
    </>
  ),
  browser: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 9h18M6.5 6.5h.01M9 6.5h.01" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="3.5" width="16" height="7" rx="2" />
      <rect x="4" y="13.5" width="16" height="7" rx="2" />
      <path d="M8 7h.01M8 17h.01" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9M17 6l2 2M15 8l2 2" />
    </>
  ),
};

/** One of the line icons above, at the size of its container. */
function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {ICON[name]}
    </svg>
  );
}

/** What the diagram shows for one box. */
interface ArchNodeInfo {
  /** step number, for the boxes on the main path */
  n?: number;
  tone: ArchTone;
  icon: IconName;
  where: ArchWhere;
  title: TH_EN;
  /** one line under the title */
  sub: TH_EN;
  /** the explanation shown in the bubble */
  detail: TH_EN;
  /** the source file that does this step */
  code?: string;
}

const ARCH: Record<ArchId, ArchNodeInfo> = {
  picture: {
    tone: 'plain',
    icon: 'picture',
    where: 'browser',
    title: ['รูป', 'Picture'],
    sub: ['แคปจอ · วาง · กล้อง', 'screenshot · paste · camera'],
    detail: [
      'ลากรูปมาวาง วางจากคลิปบอร์ด เลือกไฟล์ หรือถ่ายด้วยกล้องในหน้า "ตาต่อไป" ภาพจากกล้องอยู่ในเบราว์เซอร์ ส่งเฉพาะรูปที่กดถ่าย',
      'Drop, paste or choose a picture, or take one with the camera on the "Next move" page. The live camera view stays in the browser; only the photo taken is sent.',
    ],
    code: 'client/src/components/PictureImport.tsx',
  },
  shrink: {
    tone: 'plain',
    icon: 'shrink',
    where: 'browser',
    title: ['ย่อรูป', 'Shrink'],
    sub: ['JPEG ≤ 1280 px', 'JPEG ≤ 1280 px'],
    detail: [
      'ย่อรูปเป็น JPEG ด้านยาวไม่เกิน 1280 px ให้ส่งได้เร็วและไม่เกินขนาดที่เซิร์ฟเวอร์รับ',
      'The picture becomes a JPEG at most 1280 px on its long side, so it uploads quickly and fits what the server accepts.',
    ],
    code: 'client/src/vision/api.ts',
  },
  post: {
    tone: 'plain',
    icon: 'send',
    where: 'browser',
    title: ['POST /api/vision/read', 'POST /api/vision/read'],
    sub: ['รูป + กระดานรอบก่อน (ถ้ามี)', 'picture + earlier board, if any'],
    detail: [
      'ส่งรูปไปที่เซิร์ฟเวอร์ พร้อมกระดานจากการอ่านรอบก่อนถ้ามี เซิร์ฟเวอร์เป็นที่เดียวที่มี API key ของโมเดล เบราว์เซอร์ไม่เคยเห็น key และรูปอยู่ในหน่วยความจำเฉพาะระหว่างอ่าน ไม่ถูกบันทึกลงดิสก์ ฐานข้อมูล หรือ log',
      'The picture goes to the server, with the board from an earlier reading if there is one. Only the server holds the model’s API key; browsers never see it. The picture stays in memory only while it is read: it is not written to disk, the database or the logs.',
    ],
    code: 'server/src/vision.ts',
  },
  point: {
    n: 1,
    tone: 'neural',
    icon: 'eye',
    where: 'google',
    title: ['ระบุตำแหน่ง', 'Point'],
    sub: ['มุม 4 มุม + หมากทุกเม็ด', '4 corners + every stone'],
    detail: [
      'ส่วน neural และเป็นส่วนเดียวที่ไม่มีอะไรรับประกันว่าถูก เซิร์ฟเวอร์ส่งรูปให้ Gemini ระบุตำแหน่งมุมทั้ง 4 ของตารางและหมากทุกเม็ด เป็นพิกัด [y, x] 0–1000 ตาม JSON schema ถ้ารุ่นแรกไม่ว่างใช้รุ่นถัดไป: robotics-er-2-preview → 3.5-flash-lite → 3.1-flash-lite',
      'The neural part, and the only part with no guarantee of being right. The server asks Gemini to point at the 4 grid corners and every stone as [y, x] from 0 to 1000, in a JSON schema. A busy model hands over to the next: robotics-er-2-preview → 3.5-flash-lite → 3.1-flash-lite.',
    ],
    code: 'ai/neuro-symbolic/reader.ts',
  },
  gate1: {
    n: 2,
    tone: 'sym',
    icon: 'braces',
    where: 'server',
    title: ['ด่าน 1', 'Gate 1'],
    sub: ['รูปแบบคำตอบ', 'answer format'],
    detail: [
      'คำตอบต้องเป็น JSON ที่มีมุมครบ 4 มุม รายการหมากดำและขาว และตัวเลขอยู่ในช่วง 0–1000',
      'The answer must be JSON with all 4 corners, a list of black and a list of white stones, and numbers from 0 to 1000.',
    ],
    code: 'ai/neuro-symbolic/reader.ts · parseReading',
  },
  homography: {
    n: 3,
    tone: 'sym',
    icon: 'grid',
    where: 'server',
    title: ['Homography', 'Homography'],
    sub: ['รูป → จุดตัด', 'picture → intersections'],
    detail: [
      'มุมทั้ง 4 กำหนดการแปลงมุมมองระหว่างรูปกับกระดานได้แบบเดียว จึงคำนวณได้ว่าแต่ละจุดในรูปตรงกับตำแหน่งไหนบนตาราง แล้ววางลงจุดตัดที่ใกล้ที่สุด รูปเอียงก็ใช้ได้ และโมเดลไม่ต้องนับเส้นเอง',
      'Four corners fix exactly one perspective mapping between picture and board, so every point in the picture maps to a place on the grid and goes to the nearest intersection. Tilted photos work, and the model never counts lines.',
    ],
    code: 'ai/neuro-symbolic/geometry.ts',
  },
  gate2: {
    n: 4,
    tone: 'sym',
    icon: 'target',
    where: 'server',
    title: ['ด่าน 2', 'Gate 2'],
    sub: ['เรขาคณิต', 'geometry'],
    detail: [
      'มุมต้องเป็นสี่เหลี่ยมจริง หมากต้องอยู่บนกระดาน ห่างจุดตัดไม่เกิน 0.45 ช่อง และไม่ซ้อนกัน ถ้าห่าง 0.35–0.45 ช่อง ยอมรับ แต่วงสีส้มไว้ให้คนตรวจ',
      'The corners must form a real board; every stone must be on it, within 0.45 of a square of an intersection, and alone there. From 0.35 to 0.45 it is accepted but ringed in orange for a person.',
    ],
    code: 'ai/neuro-symbolic/geometry.ts · placeStones',
  },
  gate3: {
    n: 5,
    tone: 'sym',
    icon: 'scale',
    where: 'server',
    title: ['ด่าน 3', 'Gate 3'],
    sub: ['กติกาของเกม', 'rules of the game'],
    detail: [
      'ดำเดินก่อนและผลัดกันเดิน ดำจึงมีเท่ากับขาวหรือมากกว่า 1 เม็ด มีห้าตัวได้ไม่เกินฝ่ายเดียว และต้องเป็นฝ่ายที่เดินล่าสุด',
      'Black moves first and players alternate, so black has as many stones as white or one more; at most one side has five in a row, and it must be the side that moved last.',
    ],
    code: 'ai/neuro-symbolic/checks.ts',
  },
  feedback: {
    n: 6,
    tone: 'loop',
    icon: 'loop',
    where: 'server',
    title: ['Feedback', 'Feedback'],
    sub: ['ส่งเหตุผลกลับ · ไม่เกิน 3 ครั้ง', 'reasons go back · 3 tries'],
    detail: [
      'ถ้าไม่ผ่านด่านไหน ข้อความที่บอกว่าผิดตรงไหนและผิดอย่างไรถูกส่งกลับให้โมเดลดูรูปใหม่ รวมไม่เกิน 3 ครั้ง ถ้าครบแล้วยังไม่ผ่าน หน้าเว็บแจ้งว่าอ่านไม่สำเร็จ',
      'When a gate fails, a message saying what is wrong and where goes back to the model, which looks again: 3 tries in all. If none passes, the page says the board could not be read.',
    ],
    code: 'ai/neuro-symbolic/pipeline.ts',
  },
  result: {
    tone: 'plain',
    icon: 'send',
    where: 'server',
    title: ['ผ่านครบ 3 ด่าน', 'All 3 gates passed'],
    sub: ['กระดาน + จุดที่ควรตรวจ', 'board + points to check'],
    detail: [
      'เซิร์ฟเวอร์ส่งกลับกระดาน จุดที่ควรตรวจ ตาของใคร และทุกครั้งที่ลองพร้อมผลของแต่ละด่าน',
      'The server sends back the board, the points to check, whose turn it is, and every try with what each gate found.',
    ],
  },
  confirm: {
    n: 8,
    tone: 'person',
    icon: 'person',
    where: 'browser',
    title: ['คนยืนยัน', 'A person confirms'],
    sub: ['ตรวจวงสีส้ม · แก้ได้', 'checks the rings · can fix'],
    detail: [
      'กระดานที่อ่านได้แสดงพร้อมวงสีส้มที่จุดควรตรวจ คนแก้ได้ก่อนกด "ใช้กระดานนี้" ฝั่ง symbolic พิสูจน์ได้ว่าคำตอบบางแบบผิดแน่ แต่พิสูจน์ไม่ได้ว่าถูก ขั้นนี้จึงจำเป็น',
      'The board is shown with orange rings on the points to check, and the person can fix it before "Use this board". The symbolic side can prove some answers wrong but never prove one right, so this step is needed.',
    ],
    code: 'client/src/components/PictureImport.tsx',
  },
  reread: {
    n: 7,
    tone: 'person',
    icon: 'crop',
    where: 'browser',
    title: ['อ่านซ้ำ', 'Read again'],
    sub: ['ไม่บังคับ · ตัดเฉพาะกระดาน', 'optional · cropped to the board'],
    detail: [
      '"ตัดเฉพาะกระดานแล้วอ่านใหม่" ตัดกระดานจากรูปเดิมตามมุมที่อ่านได้ กระดานจึงได้พิกเซลมากขึ้น แล้วส่งกลับไปอ่านพร้อมกระดานรอบแรก จุดที่สองรอบไม่ตรงกันถูกวงสีส้ม',
      '"Crop to the board and read again" cuts the board out of the original picture using the corners found, so it gets more pixels, and sends it to be read with the first board; points where the two readings differ get orange rings.',
    ],
    code: 'client/src/vision/api.ts · cropToBoard',
  },
  engine: {
    tone: 'plain',
    icon: 'tree',
    where: 'browser',
    title: ['Engine α–β', 'α–β engine'],
    sub: ['Web Worker · ข้อ 2–8', 'Web Worker · sections 2–8'],
    detail: [
      'Engine α–β จากข้อ 2–8 ค้นหาตาที่ดีที่สุดใน Web Worker หน้าเว็บจึงไม่ค้างระหว่างคิด',
      'The α–β engine from sections 2–8 searches for the best move in a Web Worker, so the page never freezes while it thinks.',
    ],
    code: 'ai/game-playing · client/src/ai-worker',
  },
  move: {
    tone: 'plain',
    icon: 'star',
    where: 'browser',
    title: ['ตาที่แนะนำ', 'Suggested move'],
    sub: ['เลือกโดย engine', 'chosen by the engine'],
    detail: [
      'ตาที่แนะนำมาจาก engine เท่านั้น โมเดลที่ดูรูปไม่ได้เลือกตาเดิน',
      'The suggested move comes from the engine alone; the model that reads the picture never picks a move.',
    ],
  },
};

const WHERE: Record<ArchWhere, TH_EN> = {
  browser: ['เบราว์เซอร์', 'Browser'],
  server: ['เซิร์ฟเวอร์', 'Server'],
  google: ['Google Gemini · เรียกจากเซิร์ฟเวอร์', 'Google Gemini · called by the server'],
};

/** One step of the play-through: the box the ring moves to, what it says there, and for how long. */
interface PlayStep {
  at: ArchId;
  /** verdict shown on that box */
  mark?: ArchMark;
  /** how long to stay on this step (default 1.3 s) */
  ms?: number;
  say: TH_EN;
}

const GATE1_OK: PlayStep = {
  at: 'gate1',
  mark: 'pass',
  say: ['ด่าน 1 ผ่าน: เป็น JSON ครบทุกส่วน ตัวเลขอยู่ในช่วง', 'Gate 1 passes: well-formed JSON, every number in range.'],
};
const HOMOGRAPHY: PlayStep = {
  at: 'homography',
  say: [
    'Homography แปลงทุกจุดในรูปเป็นตำแหน่งบนตาราง แล้ววางลงจุดตัดที่ใกล้ที่สุด',
    'The homography maps every point in the picture onto the grid and puts it on the nearest intersection.',
  ],
};

/** The same three tries as the stand-in model (ai/neuro-symbolic/mock.ts) and the step-through demo below. */
const PLAY: PlayStep[] = [
  {
    at: 'picture',
    say: [
      'เริ่มจากรูปกระดาน: แคปจอ วางจากคลิปบอร์ด หรือถ่ายด้วยกล้อง',
      'It starts with a picture of a board: a screenshot, a pasted image or a camera photo.',
    ],
  },
  {
    at: 'shrink',
    say: [
      'เบราว์เซอร์ย่อรูปเป็น JPEG ด้านยาวไม่เกิน 1280 px',
      'The browser shrinks it to a JPEG at most 1280 px on the long side.',
    ],
  },
  {
    at: 'post',
    say: [
      'ส่งรูปไปที่เซิร์ฟเวอร์ ซึ่งเป็นที่เดียวที่มี API key',
      'The picture goes to the server, the only place holding the API key.',
    ],
  },
  {
    at: 'point',
    say: [
      'ครั้งที่ 1: Gemini ระบุตำแหน่งมุมทั้ง 4 และหมากทุกเม็ดเป็นพิกัด [y, x]',
      'Try 1: Gemini points at the 4 corners and every stone as [y, x].',
    ],
  },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'fail',
    ms: 2000,
    say: [
      'ด่าน 2 ไม่ผ่าน: หมากขาวเม็ดหนึ่งถูกระบุตำแหน่งไว้กึ่งกลางระหว่างเส้น ห่างจุดตัด 0.5 ช่อง เกิน 0.45',
      'Gate 2 fails: one white stone was pointed at halfway between two lines, 0.5 of a square from any intersection (over 0.45).',
    ],
  },
  {
    at: 'feedback',
    ms: 1700,
    say: [
      'ส่งเหตุผลกลับให้โมเดล: บอกว่าเม็ดไหนผิดและผิดอย่างไร',
      'The reason goes back to the model: which stone is wrong, and how.',
    ],
  },
  { at: 'point', say: ['ครั้งที่ 2: โมเดลดูรูปใหม่และแก้เม็ดนั้น', 'Try 2: the model looks again and fixes that stone.'] },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'pass',
    say: ['ด่าน 2 ผ่าน: ทุกเม็ดอยู่ใกล้จุดตัดและไม่ซ้อนกัน', 'Gate 2 passes: every stone is near an intersection, one per point.'],
  },
  {
    at: 'gate3',
    mark: 'fail',
    ms: 2000,
    say: [
      'ด่าน 3 ไม่ผ่าน: ดำ 5 ขาว 6 เป็นไปไม่ได้ เพราะดำเดินก่อน แปลว่ามีหมากดำตกหล่น',
      'Gate 3 fails: 5 black and 6 white is impossible, since black moves first; a black stone was missed.',
    ],
  },
  {
    at: 'feedback',
    ms: 1700,
    say: [
      'ส่งเหตุผลกลับอีกครั้ง: จำนวนหมากดำกับขาวเป็นไปไม่ได้ แปลว่าน่าจะมีหมากตกหล่น',
      'The reason goes back again: the black and white counts are impossible, so a stone was probably missed.',
    ],
  },
  { at: 'point', say: ['ครั้งที่ 3: โมเดลหาหมากที่ตกหล่นเจอ', 'Try 3: the model finds the missed stone.'] },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'warn',
    ms: 1900,
    say: [
      'ด่าน 2 ผ่าน แต่มีหมากเม็ดหนึ่งห่างจุดตัด 0.40 ช่อง จึงวงสีส้มไว้ให้คนตรวจ',
      'Gate 2 passes, but one stone is 0.40 of a square off its intersection, so it gets an orange ring for a person.',
    ],
  },
  {
    at: 'gate3',
    mark: 'pass',
    say: ['ด่าน 3 ผ่าน: ดำ 6 ขาว 6 ถูกกติกา', 'Gate 3 passes: 6 black and 6 white fits the rules.'],
  },
  {
    at: 'result',
    say: [
      'ผ่านครบ 3 ด่าน เซิร์ฟเวอร์ส่งกระดานและจุดที่ควรตรวจกลับไป',
      'All 3 gates passed: the server sends back the board and the points to check.',
    ],
  },
  {
    at: 'confirm',
    ms: 1800,
    say: [
      'คนตรวจจุดที่วงสีส้ม แก้ได้ หรือกดอ่านซ้ำแบบตัดเฉพาะกระดาน แล้วกด "ใช้กระดานนี้"',
      'A person checks the orange ring, fixes anything wrong or reads again cropped to the board, then presses "Use this board".',
    ],
  },
  {
    at: 'engine',
    say: ['Engine α–β ใน Web Worker ค้นหาตาที่ดีที่สุด', 'The α–β engine searches for the best move in a Web Worker.'],
  },
  {
    at: 'move',
    ms: 1800,
    say: ['ได้ตาที่แนะนำ โมเดลไม่ได้เลือกตาเดินเลย', 'Out comes the suggested move; the model never picked it.'],
  },
];

/** Gate marks and try results after `step` steps of the play-through. */
function playState(step: number) {
  const marks: Partial<Record<ArchId, ArchMark>> = {};
  const results: ('pass' | 'fail')[] = [];
  let tries = 0;
  for (let i = 0; i <= step && i < PLAY.length; i++) {
    const s = PLAY[i];
    if (s.at === 'point') {
      tries++;
      delete marks.gate1;
      delete marks.gate2;
      delete marks.gate3;
    }
    if (s.mark) marks[s.at] = s.mark;
    if (s.mark === 'fail') results[tries - 1] = 'fail';
    if (s.at === 'gate3' && s.mark === 'pass') results[tries - 1] = 'pass';
  }
  return { marks, results, tries };
}

const MARK_GLYPH: Record<ArchMark, string> = { pass: '✓', fail: '✕', warn: '!' };

/** The architecture diagram of the board reader, with its "watch it work" play-through. */
export function NeuroArchitecture() {
  const { t, lang } = useLang();
  const tt = (x: TH_EN) => t(x[0], x[1]);
  const last = PLAY.length - 1;
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<ArchId | null>(null);
  const [hover, setHover] = useState<ArchId | null>(null);
  const figRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const spots = useRef(new Map<ArchId, HTMLElement>());
  const spot = (id: ArchId) => (el: HTMLElement | null) => {
    if (el) spots.current.set(id, el);
    else spots.current.delete(id);
  };

  // one step about every 1.3 s; the timer is the only thing that re-renders during play
  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStep((s) => Math.min(s + 1, last)), step < 0 ? 30 : (PLAY[step].ms ?? 1300));
    return () => window.clearTimeout(id);
  }, [playing, step, last]);

  // stop when the diagram leaves the screen
  useEffect(() => {
    const fig = figRef.current;
    if (!playing || !fig || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setPlaying(false);
    });
    io.observe(fig);
    return () => io.disconnect();
  }, [playing]);

  const at = step >= 0 ? PLAY[step].at : null;
  const { marks, results, tries } = useMemo(() => playState(step), [step]);
  const focus = playing ? null : (hover ?? picked);
  const panel = focus
    ? { id: focus, text: ARCH[focus].detail, mark: marks[focus], key: `f-${focus}` }
    : at
      ? { id: at, text: PLAY[step].say, mark: PLAY[step].mark, key: `s-${step}` }
      : null;
  const panelId = panel?.id ?? null;
  const panelKey = panel?.key ?? null;

  // Place the ring on the current box and the bubble next to the box it talks about.
  // One transform each per change, animated by the GPU; nothing runs per frame here.
  // It also runs when only the bubble's text changes (panelKey), since that changes its size.
  useLayoutEffect(() => {
    const fig = figRef.current;
    const ring = ringRef.current;
    const bubble = bubbleRef.current;
    if (!fig || !ring || !bubble) return;
    if (!at) delete ring.dataset.placed;
    if (!panelId) delete bubble.dataset.placed;
    const place = () => {
      // positions are measured from inside the diagram's border, where absolute children start
      const f = fig.getBoundingClientRect();
      const ox = f.left + fig.clientLeft;
      const oy = f.top + fig.clientTop;
      const fw = fig.clientWidth;
      const fh = fig.clientHeight;
      const ringAt = at && spots.current.get(at);
      if (ringAt) {
        // the ring is drawn 46 px wide and scaled to sit 4 px outside the icon it marks,
        // inside the box's own padding, so it never covers the box's text
        const r = ringAt.getBoundingClientRect();
        ring.dataset.round = ringAt.closest('.link, .loop') ? '1' : '';
        ring.style.transform = `translate3d(${r.left - ox + r.width / 2}px, ${r.top - oy + r.height / 2}px, 0) scale(${(r.width + 8) / 46})`;
      }
      const boxEl = panelId && spots.current.get(panelId)?.closest('.anode');
      if (boxEl) {
        const r = boxEl.getBoundingClientRect();
        const w = bubble.offsetWidth;
        const h = bubble.offsetHeight;
        const cx = r.left - ox + r.width / 2;
        const x = Math.max(8, Math.min(cx - w / 2, fw - w - 8));
        const below = r.bottom - oy + 12;
        const side = below + h <= fh ? 'below' : 'above';
        const y = side === 'below' ? below : r.top - oy - h - 12;
        bubble.dataset.side = side;
        bubble.style.setProperty('--tip', `${Math.max(16, Math.min(cx - x, w - 16))}px`);
        bubble.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    };
    // first appearance: put it in place without flying in from the corner
    const fresh = [ring, bubble].filter((el) => (el === ring ? at : panelId) && !el.dataset.placed);
    for (const el of fresh) el.style.transition = 'none';
    place();
    for (const el of fresh) {
      void el.offsetWidth;
      el.style.transition = '';
      el.dataset.placed = '1';
    }
    const ro = new ResizeObserver(place);
    ro.observe(fig);
    return () => ro.disconnect();
  }, [at, panelId, panelKey, lang]);

  const pick = (id: ArchId) => {
    setPlaying(false);
    setPicked(picked === id ? null : id);
  };
  const hoverProps = (id: ArchId) => ({
    onPointerEnter: (e: { pointerType: string }) => {
      if (e.pointerType !== 'touch') setHover(id);
    },
    onPointerLeave: () => setHover(null),
  });
  const cls = (id: ArchId) =>
    [marks[id] && `m-${marks[id]}`, at === id && 'is-active', (hover ?? picked) === id && 'is-picked']
      .filter(Boolean)
      .join(' ');

  const box = (id: ArchId, extra = '') => {
    const a = ARCH[id];
    const m = marks[id];
    return (
      <button
        type="button"
        className={`anode ${a.tone} ${extra} ${cls(id)}`}
        aria-pressed={picked === id}
        onClick={() => pick(id)}
        {...hoverProps(id)}
      >
        <span className="anode-icon" ref={spot(id)}>
          <Icon name={a.icon} />
        </span>
        <span className="anode-text">
          <span className="anode-title">
            {a.n !== undefined && <span className="anode-n">{a.n}</span>}
            {tt(a.title)}
          </span>
          <span className="anode-sub">{tt(a.sub)}</span>
        </span>
        <span className="anode-mark" aria-hidden="true">
          {m ? MARK_GLYPH[m] : ''}
        </span>
      </button>
    );
  };
  const link = (id: 'post' | 'result') => (
    <div className="arch-link">
      <button
        type="button"
        className={`anode link ${cls(id)}`}
        aria-pressed={picked === id}
        onClick={() => pick(id)}
        {...hoverProps(id)}
      >
        <span className="anode-icon" ref={spot(id)}>
          <Icon name="send" />
        </span>
        <span className="anode-text">
          <span className={`anode-title${id === 'post' ? ' mono' : ''}`}>{tt(ARCH[id].title)}</span>
          <span className="anode-sub">{tt(ARCH[id].sub)}</span>
        </span>
      </button>
    </div>
  );
  const arrow = (
    <svg className="arch-arrow" viewBox="0 0 24 12" aria-hidden="true">
      <path d="M1 6h21M17 1.5l5 4.5-5 4.5" />
    </svg>
  );

  const toggle = () => {
    setPicked(null);
    if (step >= last) {
      setStep(-1);
      setPlaying(true);
    } else setPlaying(!playing);
  };

  return (
    <figure
      className="widget arch"
      ref={figRef}
      aria-label={t('แผนภาพสถาปัตยกรรมของการอ่านกระดานจากรูป', 'Architecture diagram of reading a board from a picture')}
    >
      <div className="arch-bar">
        <button type="button" className="btn primary" onClick={toggle}>
          <svg className="arch-btn-icon fill" viewBox="0 0 24 24" aria-hidden="true">
            {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l10.5-6.5z" />}
          </svg>
          {playing
            ? t('หยุด', 'Pause')
            : step >= last
              ? t('ดูอีกครั้ง', 'Watch again')
              : step >= 0
                ? t('เล่นต่อ', 'Resume')
                : t('ดูการทำงาน', 'Watch it work')}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setPlaying(false);
            setPicked(null);
            setStep((s) => Math.min(s + 1, last));
          }}
          disabled={step >= last}
        >
          {t('ทีละขั้น', 'Step')}
          <svg className="arch-btn-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h13M13 6l6 6-6 6" />
          </svg>
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setPlaying(false);
            setPicked(null);
            setStep(-1);
          }}
          disabled={step < 0}
        >
          {t('เริ่มใหม่', 'Reset')}
        </button>
        <span
          className="arch-tries"
          aria-label={t(`ลองครั้งที่ ${Math.max(tries, 0)} จาก 3`, `Try ${Math.max(tries, 0)} of 3`)}
        >
          {t('ครั้งที่', 'Try')}
          {[1, 2, 3].map((k) => (
            <i key={k} className={`arch-try ${results[k - 1] ?? (tries === k ? 'now' : '')}`} />
          ))}
        </span>
      </div>
      <p className="muted small arch-hint">
        {t(
          'วางเมาส์หรือแตะกล่องเพื่อดูรายละเอียด หรือกด "ดูการทำงาน" เพื่อดูรูปหนึ่งรูปเดินผ่านระบบ ตามการลอง 3 ครั้งแบบเดียวกับเดโมด้านล่าง',
          'Point at or tap a box for its details, or press "Watch it work" to follow one picture through the system, over the same 3 tries as the demo below.',
        )}
      </p>

      <div className="arch-lane">
        <div className="arch-lane-head">
          <span className="lane-icon">
            <Icon name="browser" />
          </span>
          <b>{t('เบราว์เซอร์', 'Browser')}</b>
          <code className="arch-tag">client/src/vision</code>
        </div>
        <div className="arch-row">
          {box('picture')}
          {arrow}
          {box('shrink')}
        </div>
      </div>

      {link('post')}

      <div className="arch-lane">
        <div className="arch-lane-head">
          <span className="lane-icon">
            <Icon name="server" />
          </span>
          <b>{t('เซิร์ฟเวอร์', 'Server')}</b>
          <span>Express · Vercel</span>
          <code className="arch-tag">ai/neuro-symbolic</code>
          <span className="arch-tag key">
            <Icon name="key" />
            {t('API key อยู่ที่นี่ที่เดียว', 'the API key lives only here')}
          </span>
        </div>
        <div className="arch-server">
          <div className="arch-group neural">
            <div className="arch-group-head">Neural · Google Gemini</div>
            {box('point')}
          </div>
          {arrow}
          <div className="arch-group sym">
            <div className="arch-group-head">Symbolic · TypeScript</div>
            <div className="arch-chain">
              {box('gate1', 'col')}
              {arrow}
              {box('homography', 'col')}
              {arrow}
              {box('gate2', 'col')}
              {arrow}
              {box('gate3', 'col')}
            </div>
          </div>
        </div>
        <div className={`arch-back${at === 'feedback' ? ' on' : ''}`} aria-hidden="true" />
        <div className="arch-loop-row">{box('feedback')}</div>
      </div>

      {link('result')}

      <div className="arch-lane">
        <div className="arch-lane-head">
          <span className="lane-icon">
            <Icon name="browser" />
          </span>
          <b>{t('เบราว์เซอร์', 'Browser')}</b>
        </div>
        <div className="arch-row">
          {box('confirm')}
          {arrow}
          {box('engine')}
          {arrow}
          {box('move')}
        </div>
        <div className="arch-row arch-option-row">{box('reread', 'option')}</div>
      </div>

      <div className={`arch-bubble${panel ? ' on' : ''}`} ref={bubbleRef} aria-hidden="true">
        {panel && (
          <div className="arch-bubble-body" key={`${panel.key}-${lang}`}>
            <div className="arch-bubble-head">
              <span className={`anode-icon small ${ARCH[panel.id].tone}`}>
                <Icon name={ARCH[panel.id].icon} />
              </span>
              <b>
                {ARCH[panel.id].n !== undefined && `${ARCH[panel.id].n}. `}
                {tt(ARCH[panel.id].title)}
              </b>
              {panel.mark && <span className={`arch-verdict ${panel.mark}`}>{MARK_GLYPH[panel.mark]}</span>}
              <span className="arch-where">{tt(WHERE[ARCH[panel.id].where])}</span>
            </div>
            <p>{tt(panel.text)}</p>
            {focus && ARCH[focus].code && <code className="arch-tag">{ARCH[focus].code}</code>}
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {panel ? `${tt(ARCH[panel.id].title)}: ${tt(panel.text)}` : ''}
      </p>

      <span
        className={`arch-ring${at ? ' on' : ''}${at && PLAY[step].mark ? ` ${PLAY[step].mark}` : ''}`}
        ref={ringRef}
        aria-hidden="true"
      />

      <figcaption className="muted small">
        {t(
          'ตัวเลขตรงกับขั้นตอนด้านล่าง สีแดงอ่อนคือส่วน neural ซึ่งเป็นส่วนเดียวที่ไม่มีอะไรรับประกันว่าถูก ทุกคำตอบจากส่วนนี้จึงต้องผ่านส่วน symbolic สีเขียวอมฟ้าก่อนถึงมือคน',
          'Numbers match the steps below. The warm red tone marks the neural part, the only one with no guarantee of being right, so every answer from it must pass the teal symbolic part before a person sees it.',
        )}
      </figcaption>
    </figure>
  );
}
