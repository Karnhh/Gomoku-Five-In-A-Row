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
import { useLang } from '../i18n/index.tsx';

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
        <p className="muted">{t('boardReader.gettingDemoReady')}</p>
      </div>
    );

  const tries = run.reading.attempts;
  const last = tries.length + 1; // 0: the picture · 1..n: each try · n+1: the board as read
  const count = (b: ArrayLike<number>, v: number) => Array.from(b).filter((x) => x === v).length;
  const colorName = (c: Player) => (c === 1 ? t('boardReader.black') : t('boardReader.white'));
  const gateNames = [t('boardReader.gate1AnswerFormat'), t('boardReader.gate2Geometry'), t('boardReader.gate3Rules')];

  let picture = <DemoPicture overlay={null} label={t('boardReader.madeUpPhotoOfBoard')} />;
  let gates: ('pass' | 'fail' | 'skip')[] | null = null;
  let msg: string;
  let feedback: string | null = null;

  if (step === 0) {
    msg = t('boardReader.madeUpPhotoOfBoardTakenSlightly', {
      black: count(MOCK_BOARD, 1),
      white: count(MOCK_BOARD, 2),
    });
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
          label={t('boardReader.modelsAnswerDrawnOverPicture', { step })}
        />
      );
    }
    const intro = t('boardReader.tryModelPointsAt4', { step, stones: read?.stones.length ?? 0 });
    if (failed === 2 && far.length) {
      const s = far[0];
      msg = `${intro} ${t('boardReader.butStoneInRedRing', { color: colorName(s.color), offset: s.offset.toFixed(2), limit: MAX_OFFSET })}`;
    } else if (failed === 3 && read) {
      const b = read.stones.filter((s) => s.color === 1).length;
      const w = read.stones.length - b;
      msg = `${intro} ${t('boardReader.geometryPassesButItCounts', { black: b, white: w, missing: missing.length, points: missing.map(cellLabel).join(', ') })}`;
    } else if (failed === null) {
      msg = `${intro} ${t('boardReader.itPassesAll3Gates', { near: near.length, offsets: near.map((s) => s.offset.toFixed(2)).join(', '), warnAt: SUSPECT_OFFSET, limit: MAX_OFFSET })}`;
    } else {
      msg = `${intro} ${t('boardReader.itFails', { gate: gateNames[(failed ?? 1) - 1] })}`;
    }
  } else {
    const same = run.board !== null && run.board.every((v, i) => v === MOCK_BOARD[i]);
    picture = run.board ? (
      <Board
        board={run.board}
        marks={run.suspects.map((cell) => ({ cell, kind: 'suspect' as const }))}
        coords
        label={t('common.boardAsRead')}
      />
    ) : (
      picture
    );
    msg = t('boardReader.boardAsReadSeenFrom', { same: same ? 'yes' : 'no' });
  }

  return (
    <div className="widget">
      <div className="ns-demo">
        <div className="ns-demo-left">
          {picture}
          {step > 0 && step <= tries.length && (
            <p className="ns-legend muted small">{t('boardReader.bigStonesInPictureSmall')}</p>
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
              <span className="muted small">{t('boardReader.textSentBackToModel')}</span>
              <pre className="code small">{feedback}</pre>
            </div>
          )}
        </div>
      </div>
      <div className="widget-controls">
        <button className="btn" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
          {t('common.back')}
        </button>
        <button className="btn primary" onClick={() => setStep(Math.min(last, step + 1))} disabled={step >= last}>
          {t('common.next')}
        </button>
        <button className="btn" onClick={() => setStep(0)} disabled={step === 0}>
          {t('common.restart')}
        </button>
        <span className="muted small">{t('boardReader.stepOf', { step, last })}</span>
      </div>
    </div>
  );
}
