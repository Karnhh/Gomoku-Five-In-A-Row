// Step through the board reader with the sample model and check each gate.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { MAX_OFFSET, MOCK_BOARD, SUSPECT_OFFSET, boardFromPicture, mockModel } from '@gomoku/ai/neuro-symbolic';
import type { Attempt, BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { BLACK, cellLabel } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import { StepControls } from '../components/StepControls.tsx';
import { cx } from '../cx.ts';
import { countStones } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';
import { DemoPicture } from './DemoPicture.tsx';
import type { Overlay } from './DemoPicture.tsx';
import { readTry } from './demoTry.ts';
import type { DemoTry } from './demoTry.ts';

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
    let isCurrent = true;
    void boardFromPicture('demo', mockModel()).then((result) => {
      if (isCurrent) setRun(result);
    });
    return () => {
      isCurrent = false;
    };
  }, []);
  if (!run) {
    return (
      <div className="widget">
        <p className="muted">{t('boardReader.gettingDemoReady')}</p>
      </div>
    );
  }

  const { attempts } = run.reading;
  const last = attempts.length + 1; // 0: the picture · 1..n: each try · n+1: the board as read
  return (
    <div className="widget">
      <div className="ns-demo">
        {step === 0 && <PictureStep />}
        {step > 0 && step < last && <TryStep attempt={attempts[step - 1]} number={step} />}
        {step === last && <BoardStep run={run} />}
      </div>
      <StepControls step={step} last={last} onStep={setStep}>
        {t('boardReader.stepOf', { step, last })}
      </StepControls>
    </div>
  );
}

interface StepProps {
  picture: ReactNode;
  message: string;
  /** more about the picture and the answer of a try */
  legend?: ReactNode;
  gates?: ReactNode;
  feedback?: string | null;
}

/** The picture on one side, what happens on the other. */
function DemoStep({ picture, message, legend, gates, feedback }: StepProps) {
  const { t } = useLang();
  return (
    <>
      <div className="ns-demo-left">
        {picture}
        {legend && <p className="ns-legend muted small">{legend}</p>}
      </div>
      <div className="ns-demo-right">
        {gates && <div className="gate-row">{gates}</div>}
        <p className="step-msg" aria-live="polite">
          {message}
        </p>
        {feedback && (
          <div className="ns-feedback">
            <span className="muted small">{t('boardReader.textSentBackToModel')}</span>
            <pre className="code small">{feedback}</pre>
          </div>
        )}
      </div>
    </>
  );
}

/** The photo before any answer. */
function PictureStep() {
  const { t } = useLang();
  return (
    <DemoStep
      picture={<DemoPicture label={t('boardReader.madeUpPhotoOfBoard')} />}
      message={t('boardReader.madeUpPhotoOfBoardTakenSlightly', countStones(MOCK_BOARD))}
    />
  );
}

/** What of a try is worth a ring in the picture, by the gate that stopped it. */
const overlayOf = ({ corners, stones, far, near, missing }: DemoTry, failedGate: Attempt['failedGate']): Overlay => ({
  corners,
  stones,
  bad: failedGate === 2 ? far.map(({ point }) => point) : [],
  suspect: failedGate === null ? near.map(({ point }) => point) : [],
  missing: failedGate === 3 ? missing : [],
});

/** One answer of the model, and which gate stopped it. */
function TryStep({ attempt, number }: { attempt: Attempt; number: number }) {
  const { t } = useLang();
  const { failedGate, feedback } = attempt;
  const read = readTry(attempt);
  const describe = useTryStory();
  return (
    <DemoStep
      picture={
        <DemoPicture
          overlay={read ? overlayOf(read, failedGate) : undefined}
          label={
            read ? t('boardReader.modelsAnswerDrawnOverPicture', { step: number }) : t('boardReader.madeUpPhotoOfBoard')
          }
        />
      }
      legend={t('boardReader.bigStonesInPictureSmall')}
      gates={<Gates failed={failedGate} />}
      message={`${t('boardReader.tryModelPointsAt4', { step: number, stones: read?.stones.length ?? 0 })} ${describe(read, failedGate)}`}
      feedback={feedback}
    />
  );
}

/** The names of the three gates. */
function useGateNames(): string[] {
  const { t } = useLang();
  return [t('boardReader.gate1AnswerFormat'), t('boardReader.gate2Geometry'), t('boardReader.gate3Rules')];
}

/** How a try ends, in words. */
function useTryStory() {
  const { t, num, list } = useLang();
  const gateNames = useGateNames();
  const colorName = (color: Player) => (color === BLACK ? t('boardReader.black') : t('boardReader.white'));
  const twoDigits = (offset: number) => num(offset, 2);
  return (read: DemoTry | null, failedGate: Attempt['failedGate']): string => {
    if (read && failedGate === null) {
      return t('boardReader.itPassesAll3Gates', {
        near: read.near.length,
        offsets: list(read.near.map(({ offset }) => twoDigits(offset))),
        warnAt: SUSPECT_OFFSET,
        limit: MAX_OFFSET,
      });
    }
    if (read && failedGate === 2 && read.far.length) {
      const [{ color, offset }] = read.far;
      const values = { color: colorName(color), offset: twoDigits(offset), limit: MAX_OFFSET };
      return t('boardReader.butStoneInRedRing', values);
    }
    if (read && failedGate === 3) {
      const black = read.stones.filter(({ color }) => color === BLACK).length;
      return t('boardReader.geometryPassesButItCounts', {
        black,
        white: read.stones.length - black,
        missing: read.missing.length,
        points: list(read.missing.map(cellLabel)),
      });
    }
    return t('boardReader.itFails', { gate: gateNames[(failedGate ?? 1) - 1] });
  };
}

/** Passed, stopped here, and never reached. */
const VERDICTS = { pass: '✓', fail: '✗', skip: '–' };

/** What the gates said about a try. */
function Gates({ failed }: { failed: Attempt['failedGate'] }) {
  const gateNames = useGateNames();
  const verdictOf = (gate: number) => {
    if (failed === null || gate < failed) return 'pass';
    return gate === failed ? 'fail' : 'skip';
  };
  return gateNames.map((name, i) => {
    const verdict = verdictOf(i + 1);
    return (
      <span key={i} className={cx('gate-chip', verdict)}>
        {VERDICTS[verdict]} {name}
      </span>
    );
  });
}

/** The board that was accepted. */
function BoardStep({ run: { board, suspects } }: { run: BoardFromPicture }) {
  const { t } = useLang();
  const isSame = board?.every((stone, cell) => stone === MOCK_BOARD[cell]);
  return (
    <DemoStep
      picture={
        board ? (
          <Board
            board={board}
            marks={suspects.map((cell) => ({ cell, kind: 'suspect' }))}
            label={t('common.boardAsRead')}
          />
        ) : (
          <DemoPicture label={t('boardReader.madeUpPhotoOfBoard')} />
        )
      }
      message={t('boardReader.boardAsReadSeenFrom', { same: isSame ? 'yes' : 'no' })}
    />
  );
}
