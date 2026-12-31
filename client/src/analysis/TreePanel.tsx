// The top of the engine's game tree for the position on the analysis board.
import { useMemo } from 'react';
import { buildTree } from '@gomoku/ai/game-playing';
import type { SubTree } from '@gomoku/ai/game-playing';
import { cellLabel, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { fmtScore } from '../components/fmtScore.ts';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import SubTreeView from '../components/SubTreeView.tsx';
import { useColorName } from '../components/useColorName.ts';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import type { Position } from './position.ts';

/** How many moves can be looked at in every position of the tree. */
const WIDTHS = [3, 4, 5, 6];

interface Props {
  position: Position;
  width: number;
  onWidth: (width: number) => void;
  /** the moves from the root to the chosen node */
  path: number[];
  onPath: (path: number[]) => void;
  /** play the chosen line on the board */
  onFollow: () => void;
}

/** The tree, how wide it is, and the line in it that is chosen. */
export function TreePanel({ position: { board, turn }, width, onWidth, path, onPath, onFollow }: Props) {
  const { t, num } = useLang();
  // built on this thread, so only while its tab is open
  const tree = useMemo(() => buildTree(board, turn, width), [board, turn, width]);
  return (
    <section className="card panel">
      <div className="panel-head">
        <div className="field-inline">
          <span className="field-label">{t('analyze.movesPerNode')}</span>
          <SlidingChoices className="small" role="group" aria-label={t('analyze.movesPerNode')}>
            {WIDTHS.map((moves) => (
              <button key={moves} aria-pressed={width === moves} onClick={() => onWidth(moves)}>
                {num(moves)}
              </button>
            ))}
          </SlidingChoices>
        </div>
      </div>
      <p className="muted small">{t('common.thickLineIsBestPlay')}</p>
      <SubTreeView tree={tree} selected={path} onSelect={onPath} />
      <Legend turn={turn} />
      <Totals tree={tree} />
      <div className="tree-actions">
        {path.length === 0 ? (
          <span className="muted small">{t('analyze.chooseNodeToPreviewIts')}</span>
        ) : (
          <>
            <span className="mono" role="status">
              {path.map(cellLabel).join(' → ')}
            </span>
            <button className="btn primary" onClick={onFollow}>
              {t('analyze.followAndExpand')}
            </button>
            <button className="btn" onClick={() => onPath([])}>
              {t('analyze.clearPath')}
            </button>
          </>
        )}
      </div>
      <p className="muted small">{t('analyze.treeIs2PliesDeep')}</p>
    </section>
  );
}

/** What the signs in the tree mean. */
function Legend({ turn }: { turn: Player }) {
  const { t } = useLang();
  const colorName = useColorName();
  const signs = [
    ['max', `MAX (${colorName(turn)})`],
    ['min', `MIN (${colorName(other(turn))})`],
    ['leaf', 'Eval'],
    ['cut', t('analyze.prunedNeverEvaluated')],
  ];
  return (
    <div className="tree-legend muted small">
      {signs.map(([sign, meaning]) => (
        <span key={sign}>
          <i className={cx('lg', sign)} /> {meaning}
        </span>
      ))}
    </div>
  );
}

/** How much of the tree was looked at. */
function Totals({ tree: { evaluated, leaves, pruned, root } }: { tree: SubTree }) {
  const { t, num } = useLang();
  return (
    <div className="meta-row muted small">
      <span>
        {t('analyze.leavesEvaluated')} <b className="mono">{num(evaluated)}</b> / {num(leaves)}
      </span>
      <span>
        {t('analyze.prunedCount')} <b className="mono">{num(pruned)}</b>
      </span>
      <span>
        {t('analyze.rootValue')} <b className="mono">{fmtScore(root.value ?? 0, t)}</b>
      </span>
    </div>
  );
}
