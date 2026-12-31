// The small game tree under the analysis board.
import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, Ref } from 'react';
import type { SubTree } from '@gomoku/ai/game-playing';
import { cellLabel } from '@gomoku/shared/rules';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import { fitText } from './fitText.ts';
import { fmtScore } from './fmtScore.ts';
import { STEPS, layOut } from './subTreeLayout.ts';
import type { PlacedNode } from './subTreeLayout.ts';

/** The height of the drawing. */
const HEIGHT = 262;
/** A wide tree scrolls; it is drawn at least this large, up to a limit. */
const SMALLEST_SCALE = 0.8;
const WIDEST = 1400;
/** The box of a leaf is 40 wide. */
const fitInBox = fitText(37);

interface Props {
  tree: SubTree;
  selected: number[];
  onSelect: (path: number[]) => void;
}

/** 2-ply tree drawn like the textbook figure: MAX root, MIN replies, Eval leaves. */
export default function SubTreeView({ tree, selected, onSelect }: Props) {
  const { t } = useLang();
  const { nodes, width } = useMemo(() => layOut(tree), [tree]);
  const buttons = useRef<(SVGGElement | null)[]>([]);
  const [focused, setFocused] = useState('');
  // One tab stop for the whole tree, even at the widest setting (43 nodes).
  const tabStop = Math.max(
    0,
    nodes.findIndex(({ id }) => id === focused),
  );
  const isSelected = ({ path }: PlacedNode) =>
    path.length <= selected.length && path.every((move, i) => selected[i] === move);

  function onKeyDown(event: KeyboardEvent, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(nodes[index].path);
      return;
    }
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const button = buttons.current[step(nodes, index)];
    button?.focus();
    button?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  return (
    <div className="subtree-scroll">
      <svg
        className="subtree"
        viewBox={`0 0 ${width} ${HEIGHT}`}
        style={{ minWidth: Math.min(width, WIDEST) * SMALLEST_SCALE }}
        role="toolbar"
        aria-label={t('analyze.gameTreeUseArrowKeys')}
      >
        {nodes.map((placed) => placed.parent && <Edge key={`e${placed.id}`} from={placed.parent} to={placed} />)}
        {nodes.map((placed, index) => (
          <NodeButton
            key={`n${placed.id}`}
            placed={placed}
            isSelected={isSelected(placed)}
            isLastSelected={isSelected(placed) && placed.depth === selected.length}
            isTabStop={index === tabStop}
            button={(element) => {
              buttons.current[index] = element;
            }}
            onFocus={() => setFocused(placed.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            onClick={() => onSelect(placed.path)}
          />
        ))}
      </svg>
    </div>
  );
}

/** Half the height of the shapes the lines begin and end at. */
const ROOT_BASE = 14;
const REPLY_TIP = 12;
const SHAPE_TOP = 14;

/** The line between a node and one of its children. */
function Edge({ from, to }: { from: PlacedNode; to: PlacedNode }) {
  const isBest = to.node.best && from.node.best;
  return (
    <line
      className={cx('edge', to.node.pruned && 'pruned', isBest && 'best')}
      x1={from.x}
      y1={from.y + (from.depth === 0 ? ROOT_BASE : REPLY_TIP)}
      x2={to.x}
      y2={to.y - SHAPE_TOP}
    />
  );
}

/** How a kind of node is drawn: its shape, and where its value and its move are written. */
const LOOKS = {
  max: { shape: <polygon points="0,-18 22,14 -22,14" />, valueY: 5, moveY: 0 },
  min: { shape: <polygon points="0,16 20,-14 -20,-14" />, valueY: -3, moveY: -22 },
  /** a reply that ends the game: a leaf in the middle row */
  end: { shape: <rect x={-20} y={-14} width={40} height={28} rx={6} />, valueY: 0, moveY: -22 },
  leaf: { shape: <rect x={-20} y={-14} width={40} height={28} rx={6} />, valueY: 0, moveY: 27 },
};

/** The look of a node, by its row and by whether the game goes on. */
function lookOf({ depth, node }: PlacedNode) {
  if (depth === 0) return LOOKS.max;
  if (depth > 1) return LOOKS.leaf;
  return node.children.length ? LOOKS.min : LOOKS.end;
}

interface NodeProps {
  placed: PlacedNode;
  /** on the chosen line */
  isSelected: boolean;
  /** the node that was chosen */
  isLastSelected: boolean;
  isTabStop: boolean;
  button: Ref<SVGGElement>;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onClick: () => void;
}

/** A node that can be chosen. */
function NodeButton({ placed, isSelected, isLastSelected, isTabStop, button, ...events }: NodeProps) {
  const { t } = useLang();
  const { node, depth, path, x, y } = placed;
  const { shape, valueY, moveY } = lookOf(placed);
  const move = depth ? path.map(cellLabel).join(t('analyze.then')) : t('analyze.currentPosition');
  const value = node.pruned ? t('common.cut') : fmtScore(node.value ?? 0, t);
  const label = node.pruned
    ? t('analyze.nodeNotEvaluated', { move })
    : t('analyze.nodeScore', { move, score: value, best: node.best && depth ? 'yes' : 'no' });
  const states = [node.pruned && 'pruned', node.best && 'best', depth > 0 && isSelected && 'sel', node.win && 'win'];
  return (
    <g
      className={cx('tnode', `d${depth}`, ...states)}
      ref={button}
      role="button"
      tabIndex={isTabStop ? 0 : -1}
      aria-pressed={isLastSelected}
      aria-label={label}
      {...events}
      transform={`translate(${x} ${y})`}
    >
      {shape}
      <text key={value} ref={fitInBox} className="tval" y={valueY}>
        {value}
      </text>
      {depth > 0 && (
        <text className="tmove" y={moveY}>
          {cellLabel(node.move)}
        </text>
      )}
    </g>
  );
}
