// The theory page (/theory): how the AI chooses a move, from minimax to the board reader, with interactive figures.
import { Link } from 'react-router-dom';
import { Contents } from '../components/Studio.tsx';
import MinimaxDemo from '../components/MinimaxDemo.tsx';
import { CandidateDemo, DeepeningDemo, EvalDemo, OrderingBench } from '../theory/EngineDemos.tsx';
import { NeuroArchitecture } from '../theory/NeuroArchitecture.tsx';
import { NeuroDemo } from '../theory/NeuroDemo.tsx';
import { sup } from '../components/Sup.tsx';
import { useLang } from '../i18n/index.tsx';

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

      <section className="t-section" id="tree">
        <h2>{t('learn.gameAsAiSeesIt')}</h2>
        <p>{t('learn.fiveInRowIsGame')}</p>
        <p>{t('learn.thatWayIsToLook')}</p>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('learn.term')}</th>
              <th>{t('learn.meaning')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <b>{t('learn.root')}</b>
              </td>
              <td>{t('learn.positionOnBoardRightNow')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('learn.branch')}</b>
              </td>
              <td>{t('learn.oneMove')}</td>
            </tr>
            <tr>
              <td>
                <b>Node</b>
              </td>
              <td>{t('learn.positionReachedAfterThatMove')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('learn.leaf')}</b>
              </td>
              <td>{t('learn.positionWhereWeStopLooking')}</td>
            </tr>
            <tr>
              <td>
                <b>Ply</b>
              </td>
              <td>{t('learn.oneMoveByOnePlayer')}</td>
            </tr>
            <tr>
              <td>
                <b>MAX {t('common.and')} MIN</b>
              </td>
              <td>{t('learn.namesOfTwoPlayersScores')}</td>
            </tr>
          </tbody>
        </table>
        <p className="muted small">{t('learn.onThisSiteMaxIs')}</p>
      </section>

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
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('learn.propertiesOfMinimax')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('learn.doesItAlwaysFindAnswer')}</td>
              <td>{t('learn.yesIfTreeIsFinite')}</td>
            </tr>
            <tr>
              <td>{t('learn.isAnswerBestOne')}</td>
              <td>{t('learn.yesAgainstOpponentWhoPlays')}</td>
            </tr>
            <tr>
              <td>{t('learn.time')}</td>
              <td>
                <span className="mono">{sup('O(bᵐ)')}</span> {t('learn.whereBIsNumberOf')}
              </td>
            </tr>
            <tr>
              <td>{t('learn.memory')}</td>
              <td>
                <span className="mono">O(bm)</span> {t('learn.becauseItExploresOnePath')}
              </td>
            </tr>
          </tbody>
        </table>
        <p>{sup(t('learn.troubleIsOBTime'))}</p>
      </section>

      <section className="t-section" id="pruning">
        <h2>{t('learn.alphaBetaPruning')}</h2>
        <p>{t('learn.inExampleAboveAsSoon')}</p>
        <MinimaxDemo alphaBeta />
        <p>{t('learn.nameComesFromTwoValues')}</p>
        <ul className="t-list">
          <li>
            <b>α</b> {t('learn.isBestValueMaxCan')}
          </li>
          <li>
            <b>β</b> {t('learn.isBestValueMinCan')}
          </li>
        </ul>
        <p>{t('learn.wheneverAlphaIsGreaterThan')}</p>
        <div className="callout note">{t('learn.twoThingsToRememberPruning')}</div>
      </section>

      <section className="t-section" id="size">
        <h2>{t('learn.whyFullTreeIsOut')}</h2>
        <p>{t('learn.ifEveryLineWereSearched')}</p>
        <table className="data-table">
          <thead>
            <tr>
              <th />
              <th>Tic-Tac-Toe</th>
              <th>{t('learn.fiveInRow15x15')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('learn.points')}</td>
              <td className="mono">9</td>
              <td className="mono">225</td>
            </tr>
            <tr>
              <td>{t('learn.movesOnFirstTurnB')}</td>
              <td className="mono">9</td>
              <td className="mono">225</td>
            </tr>
            <tr>
              <td>{t('learn.waysToFillBoardUpper')}</td>
              <td className="mono">{sup('3⁹ = 19,683')}</td>
              <td className="mono">{sup('3²²⁵ ≈ 10¹⁰⁷')}</td>
            </tr>
            <tr>
              <td>{t('learn.gameTreeSize')}</td>
              <td className="mono">549,946</td>
              <td className="num">{sup(t('learn.aboutTenTo70'))}</td>
            </tr>
          </tbody>
        </table>
        <h3>{t('learn.howLongWouldSearchingEverything')}</h3>
        <p>{sup(t('learn.engineOnThisSiteSearches'))}</p>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('learn.suppose')}</th>
              <th>{t('learn.nodesToSearch')}</th>
              <th>{t('learn.timeNeeded')}</th>
              <th>{t('learn.versusAgeOfUniverse')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('learn.thisSiteAsItIs')}</td>
              <td className="mono">{sup('10⁷⁰')}</td>
              <td className="num">{sup(t('learn.yearsTenTo57'))}</td>
              <td className="num">{sup(t('learn.timesTenTo47'))}</td>
            </tr>
            <tr>
              <td>{t('learn.machineMillionTimesFaster')}</td>
              <td className="mono">{sup('10⁷⁰')}</td>
              <td className="num">{sup(t('learn.yearsTenTo51'))}</td>
              <td className="num">{sup(t('learn.timesTenTo41'))}</td>
            </tr>
            <tr>
              <td>{t('learn.alphaBetaWithPerfectMove')}</td>
              <td className="mono">{sup('√10⁷⁰ = 10³⁵')}</td>
              <td className="num">{sup(t('learn.yearsTenTo22'))}</td>
              <td className="num">{t('learn.trillionTimes')}</td>
            </tr>
            <tr>
              <td>{t('learn.bothAtOnce')}</td>
              <td className="mono">{sup('10³⁵')}</td>
              <td className="num">{sup(t('learn.yearsTenTo16'))}</td>
              <td className="num">{t('learn.millionTimes')}</td>
            </tr>
          </tbody>
        </table>
        <p className="muted small">{t('learn.theseAreOrderOfMagnitude')}</p>
        <p>{sup(t('learn.takeGenerousBudgetWith100'))}</p>
        <ul className="t-list">
          <li>
            <b>Cutoff test</b> {t('learn.stopAtDepthLimitInstead')}
          </li>
          <li>
            <b>Evaluation function</b> {t('learn.estimateHowGoodPositionIs')}
          </li>
        </ul>
      </section>

      <section className="t-section" id="candidates">
        <h2>{t('learn.limitingCandidateMoves')}</h2>
        <p>{sup(t('learn.reduceBFirstSinceB'))}</p>
        <CandidateDemo />
      </section>

      <section className="t-section" id="eval">
        <h2>{t('learn.cutoffEval')}</h2>
        <p>{t('learn.depthLimitedSearchIsSame')}</p>
        <pre className="code">{`function Search(state, depth, α, β):        value for the side to move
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

      <section className="t-section" id="ordering">
        <h2>{t('learn.moveOrdering')}</h2>
        <p>{sup(t('learn.section3ShowedThatAlpha'))}</p>
        <p>{t('learn.thisSiteOrdersMovesWith')}</p>
        <OrderingBench />
      </section>

      <section className="t-section" id="deepening">
        <h2>{t('learn.iterativeDeepening')}</h2>
        <p>{t('learn.weCannotKnowInAdvance')}</p>
        <p>{t('learn.thereIsBonusBestMove')}</p>
        <DeepeningDemo />
        <p className="muted small">{t('learn.allSearchingRunsInWeb')}</p>
      </section>

      <section className="t-section" id="limits">
        <h2>{t('learn.limits')}</h2>
        <ul className="t-list">
          <li>
            <b>{t('learn.estimateNotProof')}</b> {t('learn.scoresComeFromEvalAt')}
          </li>
          <li>
            <b>Horizon effect</b> {t('learn.threatOneMovePastSearch')}
          </li>
          <li>
            <b>{t('learn.scoresSwingBetweenOddAnd')}</b> {t('learn.atOddDepthsOurSide')}
          </li>
          <li>
            <b>{t('learn.movesDroppedUpFront')}</b> {t('learn.keeping1014MovesPer')}
          </li>
          <li>
            <b>{t('learn.firstPlayerHasEdge')}</b> {t('learn.fiveInRowWithoutExtra')}
          </li>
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
      <section className="t-section" id="neuro">
        <h2>{t('learn.readingBoardFromPictureNeuroSymbolicAi')}</h2>
        <p>{t('learn.sections19AssumeAi')}</p>
        <table className="data-table">
          <thead>
            <tr>
              <th></th>
              <th>{t('learn.neuralModelThatCanSee')}</th>
              <th>{t('learn.symbolicGeometryAndRules')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <b>{t('learn.goodAt')}</b>
              </td>
              <td>{t('learn.realPicturesTiltedBadlyLit')}</td>
              <td>{t('learn.exactCalculationEveryTimeAnd')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('learn.weakAt')}</b>
              </td>
              <td>{t('learn.canBeConfidentlyWrongWith')}</td>
              <td>{t('learn.cannotSeePictureAtAll')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('learn.jobOnThisSite')}</b>
              </td>
              <td>{t('learn.pointAtGridCornersAnd')}</td>
              <td>{t('learn.turnPointsIntoIntersectionsCheck')}</td>
            </tr>
          </tbody>
        </table>
        <p>{t('learn.neuroSymbolicAiLetsEach')}</p>

        <h3>{t('learn.architectureWhatRunsWhere')}</h3>
        <p>{t('learn.pictureStartsInBrowserAnd')}</p>
        <NeuroArchitecture />

        <h3>{t('learn.stepsNumbersMatchDiagram')}</h3>
        <ol className="t-list">
          <li>
            <b>{t('learn.pointNeural')}</b> {t('learn.pictureGoesToModelWhich')}
          </li>
          <li>
            <b>{t('learn.gate1AnswerFormat')}</b> {t('learn.itMustBeJsonWith')}
          </li>
          <li>
            <b>Homography</b> {t('learn.fourCornersFixExactlyOne')}
          </li>
          <li>
            <b>{t('learn.gate2Geometry')}</b> {t('learn.cornersMustFormRealBoard')}
          </li>
          <li>
            <b>{t('learn.gate3Rules')}</b> {t('learn.blackMovesFirstAndPlayers')}
          </li>
          <li>
            <b>Feedback</b> {t('learn.ifGateFailsReasonsGo')}
          </li>
          <li>
            <b>{t('learn.readAgainOptional')}</b> {t('learn.pressCropToBoardAnd')}
          </li>
          <li>
            <b>{t('common.personConfirms')}</b> {t('learn.boardIsShownWithPoints')}
          </li>
        </ol>

        <h3>{t('learn.stepThroughIt')}</h3>
        <p className="muted small">{t('learn.thisDemoUsesStandIn')}</p>
        <NeuroDemo />

        <h3>{t('learn.whyModelPointsInsteadOf')}</h3>
        <p>{t('learn.firstVersionAskedModelTo')}</p>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('learn.methodGemini35Flash')}</th>
              <th>{t('learn.screenshot4Stones')}</th>
              <th>{t('learn.photo28Stones')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('learn.write15Rows')}</td>
              <td>{t('learn.pointsWrong7To8')}</td>
              <td>{t('learn.pointsWrong34To37')}</td>
            </tr>
            <tr>
              <td>{t('learn.pointHomography')}</td>
              <td>{t('learn.everyPointRightInMost')}</td>
              <td>{t('learn.pointsWrong0To4')}</td>
            </tr>
          </tbody>
        </table>
        <p className="muted small">{t('learn.countedOverAll225Points')}</p>

        <h3>{t('learn.whatGatesCatchAndWhat')}</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('learn.modelMistake')}</th>
              <th>{t('learn.example')}</th>
              <th>{t('learn.caught')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('learn.wrongAnswerFormat')}</td>
              <td>{t('learn.notJsonCornerMissingNumber')}</td>
              <td>{t('learn.gate1Passed')}</td>
            </tr>
            <tr>
              <td>{t('learn.wrongCorners')}</td>
              <td>{t('learn.crossedOrTooSmallTo')}</td>
              <td>{t('learn.gate2Passed')}</td>
            </tr>
            <tr>
              <td>{t('learn.clearlyMisplacedPoint')}</td>
              <td>{t('learn.betweenLinesOffBoardTwo')}</td>
              <td>{t('learn.gate2Passed')}</td>
            </tr>
            <tr>
              <td>{t('learn.oneStoneReadAsWrong')}</td>
              <td>{t('learn.blackTakenForWhite')}</td>
              <td>{t('learn.gate3AlwaysBlackAnd')}</td>
            </tr>
            <tr>
              <td>{t('learn.oneStoneMissed')}</td>
              <td>{t('learn.stoneAtEdgeNotSeen')}</td>
              <td>{t('learn.sometimesGate3CatchesIt')}</td>
            </tr>
            <tr>
              <td>{t('learn.pointedLittleOff')}</td>
              <td>{t('learn.offsetRange')}</td>
              <td>{t('learn.passesRingedInOrangeFor')}</td>
            </tr>
            <tr>
              <td>{t('learn.wrongButStillLegal')}</td>
              <td>{t('learn.pointedSoFarOffIt')}</td>
              <td>{t('learn.secondReadingCroppedToBoard')}</td>
            </tr>
          </tbody>
        </table>
        <p>{t('learn.lastRowIsSameLimit')}</p>

        <h3>{t('learn.comparedWithLlmZ3')}</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('learn.step')}</th>
              <th>{t('learn.llmZ3LegalQuestions')}</th>
              <th>{t('learn.thisSiteReadingBoard')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <b>{t('learn.translate')}</b>
              </td>
              <td>{t('learn.llmTurnsStoryIntoFacts')}</td>
              <td>{t('learn.modelPointsAtCornersAnd')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('common.gate1')}</b>
              </td>
              <td>{t('learn.syntaxAndSignatureOfFacts')}</td>
              <td>{t('learn.jsonInAgreedSchema')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('learn.buildFormalModel')}</b>
              </td>
              <td>{t('learn.factsBecomeLogicFormulasFor')}</td>
              <td>{t('learn.cornersHomographyIntersections')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('learn.check')}</b>
              </td>
              <td>{t('learn.z3ProvesTrueFalseOr')}</td>
              <td>{t('learn.gate2GeometryAndGate')}</td>
            </tr>
            <tr>
              <td>
                <b>Feedback</b>
              </td>
              <td>{t('learn.tellLlmWhichFactsAre')}</td>
              <td>{t('learn.tellModelWhichStoneOr')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('learn.consistencyTest')}</b>
              </td>
              <td>{t('learn.askSameQuestionInDifferent')}</td>
              <td>{t('learn.readPictureAgainCroppedTo')}</td>
            </tr>
            <tr>
              <td>
                <b>{t('learn.limit')}</b>
              </td>
              <td>{t('learn.madeUpFactPassesEvery')}</td>
              <td>{t('learn.misplacedStoneThatIsStill')}</td>
            </tr>
          </tbody>
        </table>
        <p className="muted small">{t('learn.noModelWasTrainedOr')}</p>
        <div className="hero-actions">
          <Link to="/analyze" className="btn primary">
            {t('learn.tryReadingBoardFromPicture')}
          </Link>
        </div>
      </section>
    </main>
  );
}
