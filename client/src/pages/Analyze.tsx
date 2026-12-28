// The analysis page (/analyze): set up or import a position, and see the engine's
// suggestions, heatmap and the top of its game tree. A position can come in the URL
// (?b=H8.I9&w=G8&t=1), which is how the pattern library opens its examples.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { findWinner, isFull, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { Advisor, OtherSide } from '../analysis/Advisor.tsx';
import { TopTools, TurnRow, WholeBoardTools } from '../analysis/BoardTools.tsx';
import type { Advised } from '../analysis/BoardTools.tsx';
import { afterLine, edited, played, positionInLink } from '../analysis/position.ts';
import type { Brush } from '../analysis/position.ts';
import { TreePanel } from '../analysis/TreePanel.tsx';
import { useLatestResult } from '../analysis/useLatestResult.ts';
import { usePosition } from '../analysis/usePosition.ts';
import Board from '../components/Board.tsx';
import type { Ghost } from '../components/Board.tsx';
import PictureImport from '../components/PictureImport.tsx';
import type { ImportedBoard } from '../components/PictureResult.tsx';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import { useColorName } from '../components/useColorName.ts';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';

type Tab = 'advisor' | 'tree' | 'photo';

/** The stones of a line that has not been played. */
const ghostsOf = (path: readonly number[], turn: Player): Ghost[] =>
  path.map((cell, i) => ({ cell, color: i % 2 === 0 ? turn : other(turn), text: String(i + 1) }));

/** The analysis page. */
export default function Analyze() {
  const { t } = useLang();
  const [params] = useSearchParams();
  // starts from an empty board, unless a position was passed in the link
  const { position, canUndo, commit, undo, markChecked, markAllChecked } = usePosition(() => positionInLink(params));
  const { board, turn, last, suspects } = position;
  const [advised, setAdvised] = useState<Advised>(turn);
  const [brush, setBrush] = useState<Brush>('auto');
  const [tab, setTab] = useState<Tab>('advisor');
  const [dropped, setDropped] = useState<File>();
  const [preview, setPreview] = useState<number[] | null>(null);
  const [timeMs, setTimeMs] = useState(1000);
  const [showsHeat, setShowsHeat] = useState(true);
  const [width, setWidth] = useState(4);
  const [path, setPath] = useState<number[]>([]);
  useEffect(() => setPath([]), [board, turn, width]);

  const won = useMemo(() => findWinner(board), [board]);
  const over = !!won || isFull(board);
  const isAdvised = !over && (advised === 0 || turn === advised);
  const advice = useAdvice({ board, turn }, { active: !over && tab === 'advisor', timeMs });
  const latest = useLatestResult(advice);
  const reviewed = tab === 'photo' ? preview : null;

  const play = (cell: number) => commit(played(position, cell));

  function tap(cell: number) {
    const next = (brush === 'auto' && played(position, cell)) || edited(position, cell, brush);
    if (next) commit(next);
    // nothing to take away, but the point has been looked at
    else if (suspects.includes(cell)) markChecked(cell);
  }

  function importBoard({ board, toMove, suspects }: ImportedBoard) {
    commit({ board, turn: toMove, last: null, suspects });
    setTab('advisor');
    setAdvised(toMove);
    setBrush(1);
  }

  function takeDropped(file: File | undefined) {
    if (!file?.type.startsWith('image/')) return;
    setTab('photo');
    setDropped(file);
  }

  return (
    <main className="page analyze-page">
      <h1>{t('analyze.analyzeBoard')}</h1>
      {suspects.length > 0 && (
        <div className="callout small">
          {t('analyze.thisBoardCameFromPicture', { points: suspects.length })}
          <button className="btn sm" onClick={markAllChecked}>
            {t('analyze.allChecked')}
          </button>
        </div>
      )}

      <div className="analyze-layout">
        <div
          className={cx('workspace', reviewed && 'preview')}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            takeDropped(e.dataTransfer.files[0]);
          }}
        >
          <TopTools advised={advised} onAdvise={setAdvised} brush={brush} onBrush={setBrush} />
          {reviewed ? (
            <Board board={reviewed} clickOccupied label={t('analyze.analysisBoard')} />
          ) : (
            <Board
              board={board}
              onPlay={tap}
              clickOccupied
              lastMove={last}
              winLine={won?.line}
              heat={isAdvised && showsHeat ? advice.heat : undefined}
              ghosts={tab === 'tree' ? ghostsOf(path, turn) : undefined}
              marks={suspects.map((cell) => ({ cell, kind: 'suspect' }))}
              hoverColor={brush === 'auto' ? turn : brush || null}
              label={t('analyze.analysisBoard')}
            />
          )}
          {reviewed && <p role="status">{t('analyze.photoPreviewSelectUseThis')}</p>}
          <TurnRow {...{ position, canUndo }} isOver={over} onChange={commit} onUndo={undo} />
          <WholeBoardTools board={board} onChange={commit} />
          <details className="help">
            <summary>{t('analyze.editingTips')}</summary>
            <p className="muted small">{t('analyze.alternatePlacesBlackAndWhite')}</p>
          </details>
        </div>

        <div className="analyze-side">
          <Tabs tab={tab} onTab={setTab} />
          <PictureImport onUse={importBoard} open={tab === 'photo'} dropped={dropped} onPreview={setPreview} />
          {over && tab !== 'photo' && <GameOver winner={won?.winner} canUndo={canUndo} />}
          {!over && !isAdvised && tab === 'advisor' && (
            <OtherSide turn={turn} result={advice.result} onPlay={play} onAdvise={setAdvised} />
          )}
          {isAdvised && tab === 'advisor' && (
            <Advisor
              {...{ turn, advice, latest, timeMs, showsHeat }}
              onTime={setTimeMs}
              onShowHeat={setShowsHeat}
              onPlay={play}
            />
          )}
          {!over && tab === 'tree' && (
            <TreePanel
              {...{ position, width, path }}
              onWidth={setWidth}
              onPath={setPath}
              onFollow={() => commit(afterLine(position, path))}
            />
          )}
        </div>
      </div>
    </main>
  );
}

function Tabs({ tab, onTab }: { tab: Tab; onTab: (tab: Tab) => void }) {
  const { t } = useLang();
  const names: [Tab, string][] = [
    ['advisor', t('analyze.suggestions')],
    ['tree', t('analyze.gameTree')],
    ['photo', t('analyze.photo')],
  ];
  return (
    <SlidingChoices className="tabs" role="group" aria-label={t('analyze.analysisTools')}>
      {names.map(([id, name]) => (
        <button key={id} aria-pressed={tab === id} onClick={() => onTab(id)}>
          {name}
        </button>
      ))}
    </SlidingChoices>
  );
}

function GameOver({ winner, canUndo }: { winner?: Player; canUndo: boolean }) {
  const { t } = useLang();
  const colorName = useColorName();
  return (
    <div className="callout">
      {winner ? t('analyze.alreadyHasFive', { color: colorName(winner) }) : t('analyze.boardIsFull')}{' '}
      {canUndo ? t('analyze.undoOrClearBoardTo') : t('analyze.openBoardToolsAndClear')}
    </div>
  );
}
