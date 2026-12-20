// Step through the board reader with the sample model and check each gate.
import { useEffect, useState } from 'react';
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
import { cellLabel } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import { useLang } from '../i18n.tsx';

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
