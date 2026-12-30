// The analysis board and what is around it.
import { other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import type { Ghost } from '../components/Board.tsx';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import { TopTools, TurnRow, WholeBoardTools } from './BoardTools.tsx';
import type { Analysis } from './useAnalysis.ts';

/** The stones of a line that has not been played. */
const ghostsOf = (path: readonly number[], turn: Player): Ghost[] =>
  path.map((cell, i) => ({ cell, color: i % 2 === 0 ? turn : other(turn), text: String(i + 1) }));

/** The board with its tools. A picture of a board can be dropped on it. */
export function Workspace({ analysis }: { analysis: Analysis }) {
  const { t } = useLang();
  const { position, commit, undo, canUndo, isOver, brush, setBrush, tab, photo } = analysis;
  const { advised, setAdvised } = analysis.advisor;
  const reviewed = tab === 'photo' ? photo.preview : null;
  return (
    <div
      className={cx('workspace', reviewed && 'preview')}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        photo.takeDropped(event.dataTransfer.files[0]);
      }}
    >
      <TopTools advised={advised} onAdvise={setAdvised} brush={brush} onBrush={setBrush} />
      {reviewed ? (
        <Board board={reviewed} clickOccupied label={t('analyze.analysisBoard')} />
      ) : (
        <EditedBoard analysis={analysis} />
      )}
      {reviewed && <p role="status">{t('analyze.photoPreviewSelectUseThis')}</p>}
      <TurnRow {...{ position, canUndo }} isOver={isOver} onChange={commit} onUndo={undo} />
      <WholeBoardTools board={position.board} onChange={commit} />
      <details className="help">
        <summary>{t('analyze.editingTips')}</summary>
        <p className="muted small">{t('analyze.alternatePlacesBlackAndWhite')}</p>
      </details>
    </div>
  );
}

/** The board as it is edited, with the marks of the advisor or the chosen line of the tree. */
function EditedBoard({ analysis: { position, won, isOver, brush, tab, tap, advisor, tree } }: { analysis: Analysis }) {
  const { t } = useLang();
  const { board, turn, last, suspects } = position;
  const showsHeat = !isOver && advisor.isAdvised && advisor.showsHeat;
  return (
    <Board
      board={board}
      onPlay={tap}
      clickOccupied
      lastMove={last}
      winLine={won?.line}
      heat={showsHeat ? advisor.advice.heat : undefined}
      ghosts={tab === 'tree' ? ghostsOf(tree.path, turn) : undefined}
      marks={suspects.map((cell) => ({ cell, kind: 'suspect' }))}
      hoverColor={brush === 'auto' ? turn : brush || null}
      label={t('analyze.analysisBoard')}
    />
  );
}
