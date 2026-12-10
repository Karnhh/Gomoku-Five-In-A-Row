import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CELLS, cellLabel, findWinner, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from './Board.tsx';
import { fmtScore } from './SubTreeView.tsx';
import { EngineClient } from '../ai-worker/client.ts';
import { EVAL_WEIGHTS, evalBreakdown } from '@gomoku/ai/game-playing';
import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';
import { MAX_OFFSET, MOCK_BOARD, MOCK_CORNERS, SUSPECT_OFFSET, boardFromPicture, gridToPicture, mockModel, parseReading, pictureToGrid } from '@gomoku/ai/neuro-symbolic';
import type { Attempt, BoardFromPicture, Corners, Point } from '@gomoku/ai/neuro-symbolic';
import { SAMPLE, setupBoard } from '../data/positions.ts';
import { useLang } from '../i18n.tsx';

const sample = setupBoard(SAMPLE);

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
          <div><span className="num">{CELLS - stones}</span><span className="lbl">{t('ช่องว่างทั้งหมด', 'empty points')}</span></div>
          <span className="arrow">→</span>
          <div><span className="num accent">{candidates.length}</span><span className="lbl">{t('ช่องที่อยู่ห่างหมากไม่เกิน 2 ช่อง', 'within 2 steps of a stone')}</span></div>
        </div>
        <p className="muted">
          {t(
            'จุดสีม่วงคือตาที่ตัวคำนวณพิจารณา ช่องที่อยู่ไกลจากหมากทุกตัวแทบไม่มีผลกับเกม จึงตัดทิ้งได้ จากนั้นจัดอันดับด้วยคะแนนแบบเร็ว แล้วเก็บไว้แค่ 10–14 ตาแรกต่อ node',
            'Purple dots are the moves the engine considers. Points far from every stone hardly matter, so they are dropped. The rest are ranked with a quick score and only the top 10–14 per node are kept.',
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
          <button className="btn" onClick={() => setExtra(extra.slice(0, -1))} disabled={!extra.length}>{t('ย้อนตา', 'Undo')}</button>
          <button className="btn" onClick={() => setExtra([])} disabled={!extra.length}>{t('เริ่มใหม่', 'Reset')}</button>
          <span className="muted small">{t('คลิกกระดานเพื่อวางหมากแล้วดูค่าเปลี่ยน', 'Click the board to add stones and watch the numbers change')}</span>
        </div>
      </div>
      <div>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('feature: แนว 5 ช่องที่มีหมากเรา k ตัว และไม่มีหมากอีกฝ่าย', 'feature: lines of five with k own stones and no enemy stone')}</th>
              <th>w</th><th>{t('ดำ', 'Black')}</th><th>{t('ขาว', 'White')}</th>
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
              <td>{t('ผลรวมถ่วงน้ำหนัก', 'Weighted sum')}</td><td />
              <td className="mono">{sum(e.black)}</td>
              <td className="mono">{sum(e.white)}</td>
            </tr>
          </tbody>
        </table>
        <div className="eval-total">
          Eval ({t('มุมมองฝ่ายดำ', 'Black’s view')}) = {sum(e.black)} − {sum(e.white)} = <b className="mono">{fmtScore(total)}</b>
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

interface BenchRow { key: string; label: string; res: SearchResult | null }

/** Same position, same depth, same candidate set: only pruning and order change. */
export function OrderingBench() {
  const { t, num } = useLang();
  const getEngine = useEngine();
  const [depth, setDepth] = useState(4);
  const [rows, setRows] = useState<BenchRow[] | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    const eng = getEngine();
    eng.cancel();
    setBusy(true);
    const base: Partial<SearchOptions> = { timeMs: Infinity, minDepth: depth, maxDepth: depth, width: 8, rootWidth: 8, exactRoot: false };
    const variants: [string, string, Partial<SearchOptions>][] = [
      ['mm', t('Minimax ไม่ตัดกิ่ง', 'Minimax, no pruning'), { alphaBeta: false }],
      ['worst', t('α–β ลองตาแย่ก่อน', 'α–β, worst moves first'), { order: 'worst' }],
      ['index', t('α–β เรียงตามตำแหน่งบนกระดาน', 'α–β, board order'), { order: 'index' }],
      ['best', t('α–β ลองตาดีก่อน (move ordering)', 'α–β, best moves first (move ordering)'), { order: 'best' }],
    ];
    const out: BenchRow[] = variants.map(([key, label]) => ({ key, label, res: null }));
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
        <div className="seg small">
          {[3, 4, 5].map((d) => <button key={d} className={depth === d ? 'on' : ''} onClick={() => { setDepth(d); setRows(null); }}>{d}</button>)}
        </div>
        <button className="btn primary" onClick={run} disabled={busy}>{busy ? t('กำลังรัน…', 'Running…') : t('รันการทดลอง', 'Run the experiment')}</button>
        <span className="muted small">{t('ตำแหน่งตัวอย่างด้านบน · 8 ตาต่อ node', 'the sample position above · 8 moves per node')}</span>
      </div>
      {rows && (
        <table className="data-table bench">
          <thead><tr><th>{t('วิธี', 'Method')}</th><th>{t('node ที่ค้น', 'Nodes searched')}</th><th /><th>{t('ค่าที่ได้', 'Value')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>{r.label}</td>
                <td className="mono">{r.res ? num(r.res.nodes) : '…'}</td>
                <td className="bar-cell"><div className="bar"><i style={{ transform: `scaleX(${r.res ? Math.max(0.01, r.res.nodes / max) : 0})` }} /></div></td>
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
        <button className="btn primary" onClick={run} disabled={busy}>{busy ? t('กำลังคิด…', 'Thinking…') : t('ให้คิด 1 วินาที', 'Think for 1 second')}</button>
        <span className="muted small">{t('ตำแหน่งตัวอย่างเดิม ฝ่ายดำเดิน', 'the same sample position, Black to move')}</span>
      </div>
      {res && (
        <table className="data-table">
          <thead><tr><th>{t('ความลึก', 'Depth')}</th><th>{t('node สะสม', 'Nodes so far')}</th><th>{t('เวลาสะสม (ms)', 'Time so far (ms)')}</th><th>{t('ตาที่ดีที่สุด', 'Best move')}</th><th>{t('คะแนน', 'Score')}</th></tr></thead>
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
  const stones = [...black.map((p) => ({ p, color: 1 as Player })), ...white.map((p) => ({ p, color: 2 as Player }))].map((s) => {
    const [gx, gy] = toGrid(s.p);
    const col = Math.round(gx), row = Math.round(gy);
    const inside = col >= 0 && col < 15 && row >= 0 && row < 15;
    return { ...s, cell: inside ? row * 15 + col : -1, offset: Math.hypot(gx - col, gy - row) };
  });
  return { corners, stones };
}

/** A made-up photo of a board, taken a little from the side, with an overlay of what the model pointed at. */
function DemoPicture({ overlay, label }: {
  overlay: { corners: Corners; stones: { p: Point; color: Player }[]; bad: Point[]; suspect: Point[]; missing: number[] } | null;
  label: string;
}) {
  const photo = gridToPicture(MOCK_CORNERS);
  const xy = ([y, x]: Point) => [x, y] as const;
  const [ax, ay] = xy(photo(0, 0)), [bx, by] = xy(photo(1, 0));
  const square = Math.hypot(bx - ax, by - ay);
  const edge = [photo(-0.8, -0.8), photo(14.8, -0.8), photo(14.8, 14.8), photo(-0.8, 14.8)].map((p) => xy(p).join(',')).join(' ');
  const lines = (at: (c: number, r: number) => Point, cls: string) => Array.from({ length: 15 }, (_, i) => {
    const [x1, y1] = xy(at(0, i)), [x2, y2] = xy(at(14, i)), [x3, y3] = xy(at(i, 0)), [x4, y4] = xy(at(i, 14));
    return <g key={cls + i} className={cls}><line x1={x1} y1={y1} x2={x2} y2={y2} /><line x1={x3} y1={y3} x2={x4} y2={y4} /></g>;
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
        return <circle key={cell} className={v === 1 ? 'pstone black' : 'pstone white'} cx={x} cy={y} r={square * 0.43} />;
      })}
      {overlay && model && (
        <g>
          {lines(model, 'grid')}
          {Object.values(overlay.corners).map((p, i) => { const [x, y] = xy(p); return <rect key={i} className="corner" x={x - 9} y={y - 9} width="18" height="18" />; })}
          {overlay.missing.map((cell) => { const [x, y] = xy(photo(cell % 15, Math.floor(cell / 15))); return <circle key={'m' + cell} className="bad dashed" cx={x} cy={y} r={square * 0.75} />; })}
          {overlay.stones.map((s, i) => { const [x, y] = xy(s.p); return <circle key={i} className={s.color === 1 ? 'pt black' : 'pt white'} cx={x} cy={y} r={square * 0.17} />; })}
          {overlay.bad.map((p, i) => { const [x, y] = xy(p); return <circle key={'b' + i} className="bad" cx={x} cy={y} r={square * 0.75} />; })}
          {overlay.suspect.map((p, i) => { const [x, y] = xy(p); return <circle key={'s' + i} className="sus" cx={x} cy={y} r={square * 0.75} />; })}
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
    boardFromPicture('demo', mockModel()).then((r) => { if (live) setRun(r); });
    return () => { live = false; };
  }, []);
  if (!run) return <div className="widget"><p className="muted">{t('กำลังเตรียมเดโม…', 'Getting the demo ready…')}</p></div>;

  const tries = run.reading.attempts;
  const last = tries.length + 1; // 0: the picture · 1..n: each try · n+1: the board as read
  const count = (b: ArrayLike<number>, v: number) => Array.from(b).filter((x) => x === v).length;
  const colorName = (c: Player) => (c === 1 ? t('ดำ', 'black') : t('ขาว', 'white'));
  const gateNames = [t('ด่าน 1 รูปแบบคำตอบ', 'Gate 1 answer format'), t('ด่าน 2 เรขาคณิต', 'Gate 2 geometry'), t('ด่าน 3 กติกา', 'Gate 3 rules')];

  let picture = <DemoPicture overlay={null} label={t('รูปจำลองของกระดานที่ถ่ายเอียง', 'A made-up photo of a board, taken at an angle')} />;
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
    const missing = failed === 3 ? MOCK_BOARD.map((v, cell) => (v && !seen.has(cell) ? cell : -1)).filter((c) => c >= 0) : [];
    if (read) {
      picture = (
        <DemoPicture
          overlay={{ corners: read.corners, stones: read.stones, bad: failed === 2 ? far.map((s) => s.p) : [], suspect: failed === null ? near.map((s) => s.p) : [], missing }}
          label={t(`คำตอบครั้งที่ ${step} ของโมเดล วาดทับบนรูป`, `The model's answer ${step}, drawn over the picture`)}
        />
      );
    }
    const intro = t(
      `ครั้งที่ ${step}: โมเดลชี้มุมตาราง 4 มุม (สี่เหลี่ยมสีฟ้า) และหมาก ${read?.stones.length ?? 0} เม็ด (จุดเล็ก) จาก 4 มุมนั้น homography คำนวณเส้นตาราง (สีฟ้า) แล้ววางหมากแต่ละเม็ดลงจุดตัดที่ใกล้ที่สุด`,
      `Try ${step}: the model points at the 4 grid corners (blue squares) and at ${read?.stones.length ?? 0} stones (small dots). From those corners a homography works out the grid lines (blue), and each stone goes to its nearest intersection.`,
    );
    if (failed === 2 && far.length) {
      const s = far[0];
      msg = `${intro} ${t(
        `แต่หมาก${colorName(s.color)}ในวงแดงอยู่กึ่งกลางระหว่างสองจุดตัด ห่างจุดที่ใกล้ที่สุด ${s.offset.toFixed(2)} ช่อง (เกณฑ์ไม่เกิน ${MAX_OFFSET}) หมากจริงวางบนจุดตัดเสมอ คำตอบนี้จึงผิดแน่ ระบบไม่เดาเองว่าควรเป็นจุดไหน แต่ส่งเหตุผลกลับให้โมเดลดูรูปใหม่`,
        `But the ${colorName(s.color)} stone in the red ring is halfway between two intersections, ${s.offset.toFixed(2)} of a square from the nearest (the limit is ${MAX_OFFSET}). Real stones always sit on an intersection, so this answer is certainly wrong. The system does not guess where it should be; it sends the reason back and the model looks again.`,
      )}`;
    } else if (failed === 3 && read) {
      const b = read.stones.filter((s) => s.color === 1).length, w = read.stones.length - b;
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
    picture = run.board
      ? <Board board={run.board} marks={run.suspects.map((cell) => ({ cell, kind: 'suspect' as const }))} coords label={t('กระดานที่อ่านได้', 'The board as read')} />
      : picture;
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
              {t('ภาพใหญ่ = หมากในรูป · จุดเล็ก = ที่โมเดลชี้ · เส้นฟ้า = ตารางที่คำนวณจาก 4 มุม', 'Big = stones in the picture · small dots = where the model pointed · blue lines = the grid worked out from the 4 corners')}
            </p>
          )}
        </div>
        <div className="ns-demo-right">
          {gates && (
            <div className="gate-row">
              {gates.map((g, i) => (
                <span key={i} className={`gate-chip ${g}`}>{g === 'pass' ? '✓' : g === 'fail' ? '✗' : '–'} {gateNames[i]}</span>
              ))}
            </div>
          )}
          <p className="step-msg" aria-live="polite">{msg}</p>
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
        <button className="btn" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>{t('← ก่อนหน้า', '← Back')}</button>
        <button className="btn primary" onClick={() => setStep(Math.min(last, step + 1))} disabled={step >= last}>{t('ถัดไป →', 'Next →')}</button>
        <button className="btn" onClick={() => setStep(0)} disabled={step === 0}>{t('เริ่มใหม่', 'Restart')}</button>
        <span className="muted small">{t(`ขั้นที่ ${step} จาก ${last}`, `Step ${step} of ${last}`)}</span>
      </div>
    </div>
  );
}

// ── Architecture of the board reader: what runs where ──────────────────────

type ArchKind = 'neural' | 'sym' | 'person' | 'plain';

function ArchNode({ kind, n, title, gate, children }: { kind: ArchKind; n?: number; title: string; gate?: boolean; children?: ReactNode }) {
  return (
    <div className={`arch-node ${kind}`}>
      <div className="arch-node-title">
        {n !== undefined && <span className="arch-n">{n}</span>}
        <b>{title}</b>
        {gate && <span className="arch-x" aria-hidden="true">✗</span>}
      </div>
      {children && <div className="arch-node-text">{children}</div>}
    </div>
  );
}

function ArchArrow() {
  return <svg className="arch-arrow" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 6h21M17 1.5l5 4.5-5 4.5" /></svg>;
}

function ArchDown({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="arch-down">
      <svg viewBox="0 0 12 30" aria-hidden="true"><path d="M6 1v27M1.5 23.5l4.5 4.5 4.5-4.5" /></svg>
      <div><b>{label}</b> <span className="muted">{sub}</span></div>
    </div>
  );
}

/** Boxes and arrows for the picture reader: browser → server (neural + symbolic loop) → browser. Numbers match the step list. */
export function NeuroArchitecture() {
  const { t } = useLang();
  return (
    <figure className="widget arch" aria-label={t('แผนภาพสถาปัตยกรรมของการอ่านกระดานจากรูป', 'Architecture diagram of reading a board from a picture')}>
      <div className="arch-legend">
        <span className="arch-key neural">{t('Neural: โมเดลที่ดูรูป', 'Neural: the model that sees')}</span>
        <span className="arch-key sym">{t('Symbolic: โค้ดที่ให้ผลแน่นอน', 'Symbolic: exact code')}</span>
        <span className="arch-key person">{t('คน', 'Person')}</span>
        <span className="arch-key fail">{t('ไม่ผ่านด่าน', 'Gate failed')}</span>
      </div>

      <div className="arch-lane">
        <div className="arch-lane-head"><b>{t('เบราว์เซอร์', 'Browser')}</b><code>client/src/vision</code></div>
        <div className="arch-row">
          <ArchNode kind="plain" title={t('รูป', 'Picture')}>{t('แคปจอ วางจากคลิปบอร์ด หรือถ่ายด้วยกล้อง', 'a screenshot, a pasted image, or a camera photo')}</ArchNode>
          <ArchArrow />
          <ArchNode kind="plain" title={t('ย่อรูป', 'Shrink')}>{t('เป็น JPEG ด้านยาวไม่เกิน 1280 px', 'to a JPEG at most 1280 px on the long side')}</ArchNode>
        </div>
      </div>

      <ArchDown label="POST /api/vision/read" sub={t('ส่งรูป และกระดานจากการอ่านรอบก่อน (ถ้ามี)', 'the picture, and the board from an earlier reading if there is one')} />

      <div className="arch-lane">
        <div className="arch-lane-head">
          <b>{t('เซิร์ฟเวอร์', 'Server')}</b><span>Express · Vercel</span><code>ai/neuro-symbolic</code>
          <span>{t('API key อยู่ที่นี่ที่เดียว', 'the API key lives only here')}</span>
        </div>
        <div className="arch-server">
          <div className="arch-group neural">
            <div className="arch-group-head">Neural · Google Gemini</div>
            <ArchNode kind="neural" n={1} title={t('ชี้', 'Point')}>
              {t('ชี้มุม 4 มุมของตารางและหมากทุกเม็ด เป็นพิกัด [y, x] 0–1000 ในรูปแบบ JSON', 'points at the 4 grid corners and every stone as [y, x], 0–1000, in JSON')}
            </ArchNode>
            <p className="arch-note">
              {t('รุ่นที่ไม่ว่างจะข้ามไปรุ่นถัดไป: ', 'a busy model hands over to the next: ')}
              {['robotics-er-2-preview', '3.5-flash-lite', '3.1-flash-lite'].map((m, i) => <span key={m}>{i > 0 && ' → '}<span className="mono">{m}</span></span>)}
            </p>
          </div>
          <ArchArrow />
          <div className="arch-group sym">
            <div className="arch-group-head">Symbolic · TypeScript</div>
            <div className="arch-chain">
              <ArchNode kind="sym" n={2} title={t('ด่าน 1', 'Gate 1')} gate>{t('รูปแบบคำตอบ', 'answer format')}</ArchNode>
              <ArchArrow />
              <ArchNode kind="sym" n={3} title="Homography">{t('จุดในรูป → จุดตัดที่ใกล้ที่สุด', 'picture point → nearest intersection')}</ArchNode>
              <ArchArrow />
              <ArchNode kind="sym" n={4} title={t('ด่าน 2', 'Gate 2')} gate>{t('เรขาคณิต', 'geometry')}</ArchNode>
              <ArchArrow />
              <ArchNode kind="sym" n={5} title={t('ด่าน 3', 'Gate 3')} gate>{t('กติกาของเกม', 'rules of the game')}</ArchNode>
            </div>
          </div>
        </div>
        <div className="arch-back" aria-hidden="true" />
        <p className="arch-back-label">
          <span className="arch-n">6</span>
          <span>{t('Feedback: ไม่ผ่านด่านไหน ส่งเหตุผลกลับให้โมเดลดูรูปใหม่ รวมไม่เกิน 3 ครั้ง', 'Feedback: when a gate fails, the reasons go back and the model looks again, 3 tries in all')}</span>
        </p>
      </div>

      <ArchDown
        label={t('ผ่านครบ 3 ด่าน', 'All 3 gates passed')}
        sub={t('ส่งกลับกระดาน จุดที่ควรตรวจ และตาของใคร (ถ้าครบ 3 ครั้งยังไม่ผ่าน แจ้งว่าอ่านไม่สำเร็จ)', 'the board, the points to check and whose turn it is come back (after 3 failed tries: "could not read")')}
      />

      <div className="arch-lane">
        <div className="arch-lane-head"><b>{t('เบราว์เซอร์', 'Browser')}</b></div>
        <div className="arch-row">
          <ArchNode kind="person" n={8} title={t('คนยืนยัน', 'A person confirms')}>{t('ตรวจจุดที่วงสีส้ม แก้กระดานได้ก่อนกดใช้', 'checks the orange rings and can fix the board')}</ArchNode>
          <ArchArrow />
          <ArchNode kind="plain" title={t('Engine α–β', 'α–β engine')}>{t('ทำงานใน Web Worker ตามข้อ 2–8', 'runs in a Web Worker, sections 2–8')}</ArchNode>
          <ArchArrow />
          <ArchNode kind="plain" title={t('ตาที่แนะนำ', 'Suggested move')}>{t('โมเดลไม่ได้เลือกตาเดิน', 'the model never picks the move')}</ArchNode>
        </div>
        <p className="arch-option">
          <span className="arch-n">7</span>
          <span>
            {t(
              'ไม่บังคับ: "ตัดเฉพาะกระดานแล้วอ่านใหม่" ตัดกระดานจากรูปเดิมตามมุมที่อ่านได้ แล้วส่งกลับไปที่เซิร์ฟเวอร์พร้อมกระดานรอบแรก จุดที่สองรอบไม่ตรงกันจะถูกวงสีส้ม',
              'Optional: "Crop to the board and read again" cuts the board out of the original picture using the corners found, and sends it back to the server with the first board; points where the two readings differ get orange rings.',
            )}
          </span>
        </p>
      </div>

      <figcaption className="muted small">
        {t(
          'ตัวเลขตรงกับขั้นตอนด้านล่าง กล่องสีม่วงเป็นส่วนเดียวที่ไม่มีอะไรรับประกันว่าถูก ทุกคำตอบที่ออกจากกล่องนี้จึงต้องผ่านกล่องสีเขียวอมฟ้าก่อนถึงมือคน บนเซิร์ฟเวอร์ของเว็บนี้ รูปอยู่ในหน่วยความจำเฉพาะระหว่างอ่าน ไม่ถูกบันทึกลงดิสก์ ฐานข้อมูล หรือ log',
          'Numbers match the steps below. The purple box is the only part with no guarantee of being right, so every answer from it must pass the teal boxes before a person sees it. On this site’s server the picture stays in memory only while it is read; it is not written to disk, the database or the logs.',
        )}
      </figcaption>
    </figure>
  );
}
