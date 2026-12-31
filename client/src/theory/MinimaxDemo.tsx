// A small game tree to step through: plain minimax, or the same search with α–β pruning (minimaxSteps.ts).
import { useMemo, useState } from 'react';
import { fitText } from '../components/fitText.ts';
import { StepControls } from '../components/StepControls.tsx';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import { LEAVES, NAMES, minimaxSteps } from './minimaxSteps.ts';
import type { Step } from './minimaxSteps.ts';

/** Where the nodes are drawn: the root, the three MIN nodes, and three leaves below each of them. */
const ROOT = { x: 280, y: 34 };
const MIN_X = [100, 280, 460];
const MIN_Y = 122;
const LEAF_DX = [-56, 0, 56];
const LEAF_Y = 212;
/** How far the shapes reach from their middle. MAX is a triangle that points up, MIN one that points down. */
const MAX_SHAPE = { up: 22, down: 18, side: 28 };
const MIN_SHAPE = { up: 18, down: 20, side: 26 };
const LEAF_SHAPE = { up: 14, down: 14, side: 19 };
const fitUnderLeaf = fitText(52);
/** Where the texts are written, from the middle of their shape: values in the thick part, names beside it. */
const SIDE_TEXT = { x: 8, dy: 4 };
const ROOT_VALUE_DY = 7;
const MIN_VALUE_DY = -3;
const MIN_NAME = { dx: 34, dy: -6 };
const CUT_DY = 30;

/** The corners of a triangle from its middle: the tip, then the two at the ends of its flat side. */
const triangle = ({ x, y }: { x: number; y: number }, side: number, [tip, flat]: [number, number]): string =>
  `${x},${y + tip} ${x + side},${y + flat} ${x - side},${y + flat}`;

/** The step-through tree with its controls; `alphaBeta` switches pruning on. */
export default function MinimaxDemo({ alphaBeta }: { alphaBeta: boolean }) {
  const { t } = useLang();
  const steps = useMemo(() => minimaxSteps(alphaBeta), [alphaBeta]);
  const [step, setStep] = useState(0);
  const last = steps.length - 1;
  const shown = steps[Math.min(step, last)];
  const { message, seen } = shown;
  return (
    <div className="widget">
      <svg className="mm-tree" viewBox="0 0 560 250" role="img" aria-label={t('learn.twoPlyExampleTree')}>
        <text className="mm-side" x={SIDE_TEXT.x} y={ROOT.y + SIDE_TEXT.dy}>
          MAX
        </text>
        <text className="mm-side" x={SIDE_TEXT.x} y={MIN_Y + SIDE_TEXT.dy}>
          MIN
        </text>
        <Edges step={shown} />
        <g className={cx('mm-node max', shown.root && 'on', shown.isFinished && 'final')}>
          <polygon points={triangle(ROOT, MAX_SHAPE.side, [-MAX_SHAPE.up, MAX_SHAPE.down])} />
          <text x={ROOT.x} y={ROOT.y + ROOT_VALUE_DY}>
            {shown.root}
          </text>
        </g>
        {NAMES.map((name, i) => (
          <MinNode key={name} index={i} step={shown} />
        ))}
        {LEAVES.flatMap((leaves, i) =>
          leaves.map((value, j) => <Leaf key={`${i}-${j}`} node={i} leaf={j} value={value} step={shown} />),
        )}
      </svg>

      <p className="step-msg" aria-live="polite">
        {t(message.key, message.values)}
      </p>

      <StepControls step={step} last={last} onStep={setStep} skip>
        {t('learn.stepOfOf9Leaves', { step, last, seen })}
      </StepControls>
    </div>
  );
}

/** Is this the node that the finished search has chosen? */
const isBestAtTheEnd = ({ isFinished, best }: Step, node: number) => isFinished && best === node;

/** The lines of the tree. */
function Edges({ step }: { step: Step }) {
  return (
    <>
      {MIN_X.map((x, i) => (
        <line
          key={`r${i}`}
          className={cx('mm-edge', isBestAtTheEnd(step, i) && 'best', step.nodes[i].state === 'idle' && 'dim')}
          x1={ROOT.x}
          y1={ROOT.y + MAX_SHAPE.down}
          x2={x}
          y2={MIN_Y - MIN_SHAPE.up}
        />
      ))}
      {MIN_X.flatMap((x, i) =>
        LEAF_DX.map((dx, j) => {
          const state = step.nodes[i].leaves[j];
          return (
            <line
              key={`l${i}${j}`}
              className={cx('mm-edge', state === 'pruned' && 'pruned', state === 'unseen' && 'dim')}
              x1={x}
              y1={MIN_Y + MIN_SHAPE.down}
              x2={x + dx}
              y2={LEAF_Y - LEAF_SHAPE.up}
            />
          );
        }),
      )}
    </>
  );
}

/** A MIN node with its name and what is known of its value. */
function MinNode({ index, step }: { index: number; step: Step }) {
  const { state, value } = step.nodes[index];
  const isFocus = step.focus?.node === index && step.focus.leaf === undefined;
  const x = MIN_X[index];
  return (
    <g className={cx('mm-node min', state, isFocus && 'focus', isBestAtTheEnd(step, index) && 'final')}>
      <polygon points={triangle({ x, y: MIN_Y }, MIN_SHAPE.side, [MIN_SHAPE.down, -MIN_SHAPE.up])} />
      <text x={x} y={MIN_Y + MIN_VALUE_DY}>
        {value}
      </text>
      <text className="mm-name" x={x + MIN_NAME.dx} y={MIN_Y + MIN_NAME.dy}>
        {NAMES[index]}
      </text>
    </g>
  );
}

interface LeafProps {
  node: number;
  leaf: number;
  value: number;
  step: Step;
}

/** A leaf with its value, or the word for one that was cut off. */
function Leaf({ node, leaf, value, step }: LeafProps) {
  const { t } = useLang();
  const state = step.nodes[node].leaves[leaf];
  const isFocus = step.focus?.node === node && step.focus.leaf === leaf;
  const x = MIN_X[node] + LEAF_DX[leaf];
  return (
    <g className={cx('mm-leaf', state, isFocus && 'focus')}>
      <rect
        x={x - LEAF_SHAPE.side}
        y={LEAF_Y - LEAF_SHAPE.up}
        width={2 * LEAF_SHAPE.side}
        height={LEAF_SHAPE.up + LEAF_SHAPE.down}
        rx={6}
      />
      <text x={x} y={LEAF_Y + 1}>
        {value}
      </text>
      {state === 'pruned' && (
        <text key={t('common.cut')} ref={fitUnderLeaf} className="mm-cut" x={x} y={LEAF_Y + CUT_DY}>
          {t('common.cut')}
        </text>
      )}
    </g>
  );
}
