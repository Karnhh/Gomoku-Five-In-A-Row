// The sections of the theory page about the search: from the game as a tree to what the search cannot do.
import { Link } from 'react-router-dom';
import { DataTable } from '../components/DataTable.tsx';
import { sup } from '../components/Sup.tsx';
import { mono, num } from '../components/tableCells.ts';
import { useLang } from '../i18n/index.tsx';
import { numberLocales } from '../i18n/languages.ts';
import { CandidateDemo, EvalDemo } from './EngineDemos.tsx';
import MinimaxDemo from './MinimaxDemo.tsx';
import { DeepeningDemo, OrderingBench } from './SearchDemos.tsx';

/** The game as a tree of moves. */
export function GameTree() {
  const { t } = useLang();
  return (
    <section className="t-section" id="tree">
      <h2>{t('learn.gameAsAiSeesIt')}</h2>
      <p>{t('learn.fiveInRowIsGame')}</p>
      <p>{t('learn.thatWayIsToLook')}</p>
      <DataTable
        hasRowNames
        head={[t('learn.term'), t('learn.meaning')]}
        rows={[
          [t('learn.root'), t('learn.positionOnBoardRightNow')],
          [t('learn.branch'), t('learn.oneMove')],
          [t('learn.node'), t('learn.positionReachedAfterThatMove')],
          [t('learn.leaf'), t('learn.positionWhereWeStopLooking')],
          [t('learn.ply'), t('learn.oneMoveByOnePlayer')],
          [t('learn.maxAndMin'), t('learn.namesOfTwoPlayersScores')],
        ]}
      />
      <p className="muted small">{t('learn.onThisSiteMaxIs')}</p>
    </section>
  );
}

/** How minimax values a move. */
export function Minimax() {
  const { t, rich } = useLang();
  return (
    <section className="t-section" id="minimax">
      <h2>{t('learn.minimax')}</h2>
      <p>{t('learn.minimaxChoosesMoveByAssuming')}</p>
      <ol className="steps">
        <li>{t('learn.eachLeafAlreadyHasScore')}</li>
        <li>{t('learn.atMinNodeOpponentsTurn')}</li>
        <li>{t('learn.atMaxNodeOurTurn')}</li>
        <li>{t('learn.atRootWePlayMove')}</li>
      </ol>
      <p>{t('learn.stepThroughThisExampleTree')}</p>
      <MinimaxDemo alphaBeta={false} />
      <p>{t('learn.noticeThatMoveCHas')}</p>
      <DataTable
        head={[t('learn.propertiesOfMinimax'), null]}
        rows={[
          [t('learn.doesItAlwaysFindAnswer'), t('learn.yesIfTreeIsFinite')],
          [t('learn.isAnswerBestOne'), t('learn.yesAgainstOpponentWhoPlays')],
          [t('learn.time'), rich('learn.whereBIsNumberOf', { formula: <span className="mono">{sup('O(bᵐ)')}</span> })],
          [t('learn.memory'), rich('learn.becauseItExploresOnePath', { formula: <span className="mono">O(bm)</span> })],
        ]}
      />
      <p>{sup(t('learn.troubleIsOBTime'))}</p>
    </section>
  );
}

/** What α–β can leave out. */
export function Pruning() {
  const { t, rich } = useLang();
  return (
    <section className="t-section" id="pruning">
      <h2>{t('learn.alphaBetaPruning')}</h2>
      <p>{t('learn.inExampleAboveAsSoon')}</p>
      <MinimaxDemo alphaBeta />
      <p>{t('learn.nameComesFromTwoValues')}</p>
      <ul className="t-list">
        <li>{rich('learn.isBestValueMaxCan')}</li>
        <li>{rich('learn.isBestValueMinCan')}</li>
      </ul>
      <p>{t('learn.wheneverAlphaIsGreaterThan')}</p>
      <div className="callout note">{t('learn.twoThingsToRememberPruning')}</div>
    </section>
  );
}

/** The ways to fill the board of tic-tac-toe, legal or not (3⁹), and the positions in its game tree. */
const TIC_TAC_TOE = { fillings: 19_683, treeNodes: 549_946 };

/** Why nobody can search the whole tree. */
export function TreeSize() {
  const { t, rich, lang } = useLang();
  // 549,946 or 549.946: the table keeps the digits 0–9 in every language, like its formulas
  const grouped = (count: number) => count.toLocaleString(numberLocales(lang), { numberingSystem: 'latn' });
  return (
    <section className="t-section" id="size">
      <h2>{t('learn.whyFullTreeIsOut')}</h2>
      <p>{t('learn.ifEveryLineWereSearched')}</p>
      <DataTable
        head={[null, t('learn.ticTacToe'), t('learn.fiveInRow15x15')]}
        rows={[
          [t('learn.points'), mono('9'), mono('225')],
          [t('learn.movesOnFirstTurnB'), mono('9'), mono('225')],
          [
            t('learn.waysToFillBoardUpper'),
            mono(sup(`3⁹ = ${grouped(TIC_TAC_TOE.fillings)}`)),
            mono(sup('3²²⁵ ≈ 10¹⁰⁷')),
          ],
          [t('learn.gameTreeSize'), mono(grouped(TIC_TAC_TOE.treeNodes)), num(sup(t('learn.aboutTenTo70')))],
        ]}
      />
      <h3>{t('learn.howLongWouldSearchingEverything')}</h3>
      <p>{sup(t('learn.engineOnThisSiteSearches'))}</p>
      <DataTable
        head={[t('learn.suppose'), t('learn.nodesToSearch'), t('learn.timeNeeded'), t('learn.versusAgeOfUniverse')]}
        rows={[
          [
            t('learn.thisSiteAsItIs'),
            mono(sup('10⁷⁰')),
            num(sup(t('learn.yearsTenTo57'))),
            num(sup(t('learn.timesTenTo47'))),
          ],
          [
            t('learn.machineMillionTimesFaster'),
            mono(sup('10⁷⁰')),
            num(sup(t('learn.yearsTenTo51'))),
            num(sup(t('learn.timesTenTo41'))),
          ],
          [
            t('learn.alphaBetaWithPerfectMove'),
            mono(sup('√10⁷⁰ = 10³⁵')),
            num(sup(t('learn.yearsTenTo22'))),
            num(t('learn.trillionTimes')),
          ],
          [t('learn.bothAtOnce'), mono(sup('10³⁵')), num(sup(t('learn.yearsTenTo16'))), num(t('learn.millionTimes'))],
        ]}
      />
      <p className="muted small">{t('learn.theseAreOrderOfMagnitude')}</p>
      <p>{sup(t('learn.takeGenerousBudgetWith100'))}</p>
      <ul className="t-list">
        <li>{rich('learn.stopAtDepthLimitInstead')}</li>
        <li>{rich('learn.estimateHowGoodPositionIs')}</li>
      </ul>
    </section>
  );
}

/** Which moves are looked at. */
export function Candidates() {
  const { t } = useLang();
  return (
    <section className="t-section" id="candidates">
      <h2>{t('learn.limitingCandidateMoves')}</h2>
      <p>{sup(t('learn.reduceBFirstSinceB'))}</p>
      <CandidateDemo />
    </section>
  );
}

/** How a position is valued before its end. */
export function Evaluation() {
  const { t } = useLang();
  return (
    <section className="t-section" id="eval">
      <h2>{t('learn.cutoffEval')}</h2>
      <p>{t('learn.depthLimitedSearchIsSame')}</p>
      {/* it scrolls sideways on a phone, so the keyboard has to reach it */}
      <pre className="code" tabIndex={0}>{`function Search(state, depth, α, β):        value for the side to move
    if the last move made five  →  return −WIN         ← Terminal?  (the side to move has lost)
    if depth = 0                →  return Eval(state)   ← Cutoff?
    for each move in Candidates(state), best first:
        v ← −Search(Result(state, move), depth − 1, −β, −α)
        α ← max(α, v)
        if α ≥ β  →  break                              ← prune
    return α`}</pre>
      <p className="muted small">{t('learn.thisIsWrittenInForm')}</p>
      <p>{t('learn.commonFormOfEvalIs')}</p>
      <EvalDemo />
      <div className="callout note">{t('learn.twoExtraRulesIfSide')}</div>
      <p>{t('learn.inDeterministicGamesExactEval')}</p>
    </section>
  );
}

/** Why the order of the moves matters. */
export function Ordering() {
  const { t } = useLang();
  return (
    <section className="t-section" id="ordering">
      <h2>{t('learn.moveOrdering')}</h2>
      <p>{sup(t('learn.section3ShowedThatAlpha'))}</p>
      <p>{t('learn.thisSiteOrdersMovesWith')}</p>
      <OrderingBench />
    </section>
  );
}

/** Depth after depth, until the time is up. */
export function Deepening() {
  const { t } = useLang();
  return (
    <section className="t-section" id="deepening">
      <h2>{t('learn.iterativeDeepening')}</h2>
      <p>{t('learn.weCannotKnowInAdvance')}</p>
      <p>{t('learn.thereIsBonusBestMove')}</p>
      <DeepeningDemo />
      <p className="muted small">{t('learn.allSearchingRunsInWeb')}</p>
    </section>
  );
}

/** What this search cannot do. */
export function Limits() {
  const { t, rich } = useLang();
  return (
    <section className="t-section" id="limits">
      <h2>{t('learn.limits')}</h2>
      <ul className="t-list">
        <li>{rich('learn.scoresComeFromEvalAt')}</li>
        <li>{rich('learn.threatOneMovePastSearch')}</li>
        <li>{rich('learn.atOddDepthsOurSide')}</li>
        <li>{rich('learn.keeping1014MovesPer')}</li>
        <li>{rich('learn.fiveInRowWithoutExtra')}</li>
      </ul>
      <p>{t('learn.toSeeTreeOfReal')}</p>
      <div className="hero-actions">
        <Link to="/analyze" className="btn primary">
          {t('learn.tryAdvisor')}
        </Link>
        <Link to="/patterns" className="btn">
          {t('learn.seePatterns')}
        </Link>
      </div>
    </section>
  );
}
