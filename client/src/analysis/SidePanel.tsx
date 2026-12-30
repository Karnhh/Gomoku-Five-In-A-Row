// The panel beside the analysis board.
import type { Player } from '@gomoku/shared/rules';
import PictureImport from '../components/PictureImport.tsx';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import { useColorName } from '../components/useColorName.ts';
import { useLang } from '../i18n/index.tsx';
import { Advisor, OtherSide } from './Advisor.tsx';
import { afterLine } from './position.ts';
import { TreePanel } from './TreePanel.tsx';
import type { Analysis, Tab } from './useAnalysis.ts';

/** Beside the board: the engine's suggestions, its game tree, or a picture to read a board from. */
export function SidePanel({ analysis }: { analysis: Analysis }) {
  const { position, commit, canUndo, won, isOver, tab, setTab, photo, tree } = analysis;
  const { width, setWidth, path, setPath } = tree;
  return (
    <div className="analyze-side">
      <Tabs tab={tab} onTab={setTab} />
      <PictureImport
        onUse={photo.importBoard}
        open={tab === 'photo'}
        dropped={photo.dropped}
        onPreview={photo.setPreview}
      />
      {isOver && tab !== 'photo' && <GameOver winner={won?.winner} canUndo={canUndo} />}
      {!isOver && tab === 'advisor' && <Suggestions analysis={analysis} />}
      {!isOver && tab === 'tree' && (
        <TreePanel
          {...{ position, width, path }}
          onWidth={setWidth}
          onPath={setPath}
          onFollow={() => commit(afterLine(position, path))}
        />
      )}
    </div>
  );
}

/** The advice for the side to move, or a note that it gets none. */
function Suggestions({ analysis: { position, play, advisor } }: { analysis: Analysis }) {
  const { turn } = position;
  const { advice, latest, timeMs, showsHeat } = advisor;
  if (!advisor.isAdvised) {
    return <OtherSide turn={turn} result={advice.result} onPlay={play} onAdvise={advisor.setAdvised} />;
  }
  return (
    <Advisor
      {...{ turn, advice, latest, timeMs, showsHeat }}
      onTime={advisor.setTimeMs}
      onShowHeat={advisor.setShowsHeat}
      onPlay={play}
    />
  );
}

/** Chooses what the panel shows. */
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

/** Why there is nothing to suggest, and what to do about it. */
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
