// The theory page (/theory): how the AI chooses a move, from minimax to the board reader, with interactive figures.
import { Contents } from '../components/Studio.tsx';
import { useLang } from '../i18n/index.tsx';
import { BoardReader } from '../theory/ReaderSection.tsx';
import {
  Candidates,
  Deepening,
  Evaluation,
  GameTree,
  Limits,
  Minimax,
  Ordering,
  Pruning,
  TreeSize,
} from '../theory/SearchSections.tsx';

/** The theory page. */
export default function Theory() {
  const { t } = useLang();
  const toc: [string, string][] = [
    ['tree', t('learn.gameAsAiSeesIt')],
    ['minimax', t('learn.minimax')],
    ['pruning', t('learn.alphaBetaPruning')],
    ['size', t('learn.whyFullTreeIsOut')],
    ['candidates', t('learn.limitingCandidateMoves')],
    ['eval', t('learn.cutoffEval')],
    ['ordering', t('learn.moveOrdering')],
    ['deepening', t('learn.iterativeDeepening')],
    ['limits', t('learn.limits')],
    ['neuro', t('learn.readingBoardFromPictureNeuro')],
  ];
  return (
    <main className="page theory-page">
      <h1>{t('learn.howAiChoosesMove')}</h1>
      <p className="muted">{t('learn.tryMoveCompareSearchStrategies')}</p>
      <Contents items={toc} />
      <GameTree />
      <Minimax />
      <Pruning />
      <TreeSize />
      <Candidates />
      <Evaluation />
      <Ordering />
      <Deepening />
      <Limits />
      <BoardReader />
    </main>
  );
}
