// The small game tree under the analysis board, and the score format used everywhere advice is shown.
import { useRef, useState } from 'react';
import { cellLabel } from '@gomoku/shared/rules';
import { WIN_THRESHOLD } from '@gomoku/ai/game-playing';
import type { SubTree, TreeNode } from '@gomoku/ai/game-playing';
import { type Translate, useLang } from '../i18n/index.tsx';
import { fitText } from './fitText.ts';

/** A score as shown on the page; forced results read as a win or a loss in the page's language when `t` is given. */
export function fmtScore(v: number, t?: Translate): string {
  if (v >= WIN_THRESHOLD) return t ? t('analyze.win') : 'WIN';
  if (v <= -WIN_THRESHOLD) return t ? t('analyze.loss') : 'LOSS';
  const a = Math.abs(v);
  const s = a >= 10_000 ? `${Math.round(a / 1000)}k` : String(a);
  return v > 0 ? `+${s}` : v < 0 ? `−${s}` : '0';
}

const SLOT = 46;
const Y = [34, 128, 226];
/** The box of a leaf is 40 wide. */
const fitInBox = fitText(37);

interface Placed {
  node: TreeNode;
  x: number;
  y: number;
  path: number[];
  parent?: Placed;
}

/** 2-ply tree drawn like the textbook figure: MAX root, MIN replies, Eval leaves. */
export default function SubTreeView({
  tree,
  selected,
  onSelect,
}: {
  tree: SubTree;
  selected: number[];
  onSelect: (path: number[]) => void;
}) {
  const { t } = useLang();
  const buttons = useRef<(SVGGElement | null)[]>([]);
  const [focusPath, setFocusPath] = useState('');
  const placed: Placed[] = [];
  let slot = 0;
  const kids: Placed[] = [];
  const root: Placed = { node: tree.root, x: 0, y: Y[0], path: [] };
  for (const child of tree.root.children) {
    const c: Placed = { node: child, x: 0, y: Y[1], path: [child.move], parent: root };
    if (child.children.length === 0) {
      c.x = (slot++ + 0.5) * SLOT;
    } else {
      const first = slot;
      for (const leaf of child.children) {
        placed.push({ node: leaf, x: (slot++ + 0.5) * SLOT, y: Y[2], path: [child.move, leaf.move], parent: c });
      }
      c.x = ((first + slot) / 2) * SLOT;
    }
    kids.push(c);
  }
  const width = Math.max(slot, 1) * SLOT;
  root.x = width / 2;
  const all = [root, ...kids, ...placed];
  const isSel = (p: Placed) =>
    p.path.length > 0 && p.path.every((m, i) => selected[i] === m) && p.path.length <= selected.length;

  // One tab stop for the whole tree, even at the widest setting (43 nodes).
  const tabStop = Math.max(
    0,
    all.findIndex((p) => p.path.join('-') === focusPath),
  );
  const navigate = (e: React.KeyboardEvent<SVGGElement>, p: Placed, index: number) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(p.path);
      return;
    }
    let next: number;
    switch (e.key) {
      case 'ArrowLeft':
        next = index - 1;
        break;
      case 'ArrowRight':
        next = index + 1;
        break;
      case 'ArrowUp':
        next = p.parent ? all.indexOf(p.parent) : 0;
        break;
      case 'ArrowDown':
        next = all.findIndex((child) => child.parent === p);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = all.length - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    const button = buttons.current[next];
    button?.focus();
    button?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  return (
    <div className="subtree-scroll">
      <svg
        className="subtree"
        viewBox={`0 0 ${width} 262`}
        style={{ minWidth: Math.min(width, 1400) * 0.8 }}
        role="toolbar"
        aria-label={t('analyze.gameTreeUseArrowKeys')}
      >
        {all
          .filter((p) => p.parent)
          .map((p) => (
            <line
              key={`e${p.path.join('-')}`}
              className={`edge ${p.node.pruned ? 'pruned' : ''} ${p.node.best && p.parent!.node.best ? 'best' : ''}`}
              x1={p.parent!.x}
              y1={p.parent!.y + (p.parent!.path.length === 0 ? 14 : 12)}
              x2={p.x}
              y2={p.y - 14}
            />
          ))}
        {all.map((p, index) => {
          const depth = p.path.length;
          const n = p.node;
          const id = p.path.join('-');
          const label = depth ? p.path.map(cellLabel).join(t('analyze.then')) : t('analyze.currentPosition');
          const cls = `tnode d${depth} ${n.pruned ? 'pruned' : ''} ${n.best ? 'best' : ''} ${isSel(p) ? 'sel' : ''} ${n.win ? 'win' : ''}`;
          const val = n.pruned ? t('common.cut') : fmtScore(n.value ?? 0, t);
          return (
            <g
              key={`n${id}`}
              className={cls}
              ref={(button) => {
                buttons.current[index] = button;
              }}
              role="button"
              tabIndex={index === tabStop ? 0 : -1}
              aria-pressed={depth === selected.length && (depth === 0 || isSel(p))}
              aria-label={
                n.pruned
                  ? t('analyze.nodeNotEvaluated', { move: label })
                  : t('analyze.nodeScore', { move: label, score: val, best: n.best && depth ? 'yes' : 'no' })
              }
              onFocus={() => setFocusPath(id)}
              onKeyDown={(e) => navigate(e, p, index)}
              onClick={() => onSelect(p.path)}
              transform={`translate(${p.x} ${p.y})`}
            >
              {depth === 0 && <polygon points="0,-18 22,14 -22,14" />}
              {depth === 1 && n.children.length > 0 && <polygon points="0,16 20,-14 -20,-14" />}
              {(depth === 2 || (depth === 1 && n.children.length === 0)) && (
                <rect x={-20} y={-14} width={40} height={28} rx={6} />
              )}
              <text
                key={val}
                ref={fitInBox}
                className="tval"
                y={depth === 0 ? 5 : depth === 1 && n.children.length > 0 ? -3 : 0}
              >
                {val}
              </text>
              {depth > 0 && (
                <text className="tmove" y={depth === 2 ? 27 : -22}>
                  {cellLabel(n.move)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
