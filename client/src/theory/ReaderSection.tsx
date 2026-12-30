// The section of the theory page about reading a board from a picture with a model that sees and rules that check.
import { Link } from 'react-router-dom';
import { DataTable } from '../components/DataTable.tsx';
import { useLang } from '../i18n/index.tsx';
import { NeuroArchitecture } from './NeuroArchitecture.tsx';
import { NeuroDemo } from './NeuroDemo.tsx';

/** The whole section. */
export function BoardReader() {
  return (
    <section className="t-section" id="neuro">
      <HowBothHelp />
      <ReaderArchitecture />
      <ReaderSteps />
      <ReaderDemo />
      <WhyPoints />
      <WhatGatesCatch />
      <ComparedWithZ3 />
    </section>
  );
}

/** What each side is good at. */
function HowBothHelp() {
  const { t } = useLang();
  return (
    <>
      <h2>{t('learn.readingBoardFromPictureNeuroSymbolicAi')}</h2>
      <p>{t('learn.sections19AssumeAi')}</p>
      <DataTable
        hasRowNames
        head={[null, t('learn.neuralModelThatCanSee'), t('learn.symbolicGeometryAndRules')]}
        rows={[
          [t('learn.goodAt'), t('learn.realPicturesTiltedBadlyLit'), t('learn.exactCalculationEveryTimeAnd')],
          [t('learn.weakAt'), t('learn.canBeConfidentlyWrongWith'), t('learn.cannotSeePictureAtAll')],
          [t('learn.jobOnThisSite'), t('learn.pointAtGridCornersAnd'), t('learn.turnPointsIntoIntersectionsCheck')],
        ]}
      />
      <p>{t('learn.neuroSymbolicAiLetsEach')}</p>
    </>
  );
}

/** The diagram. */
function ReaderArchitecture() {
  const { t } = useLang();
  return (
    <>
      <h3>{t('learn.architectureWhatRunsWhere')}</h3>
      <p>{t('learn.pictureStartsInBrowserAnd')}</p>
      <NeuroArchitecture />
    </>
  );
}

/** The steps in words, numbered like the diagram. */
function ReaderSteps() {
  const { t, rich } = useLang();
  return (
    <>
      <h3>{t('learn.stepsNumbersMatchDiagram')}</h3>
      <ol className="t-list">
        <li>{rich('learn.pictureGoesToModelWhich')}</li>
        <li>{rich('learn.itMustBeJsonWith')}</li>
        <li>{rich('learn.fourCornersFixExactlyOne')}</li>
        <li>{rich('learn.cornersMustFormRealBoard')}</li>
        <li>{rich('learn.blackMovesFirstAndPlayers')}</li>
        <li>{rich('learn.ifGateFailsReasonsGo')}</li>
        <li>{rich('learn.pressCropToBoardAnd')}</li>
        <li>{rich('learn.boardIsShownWithPoints', { label: t('common.personConfirms') })}</li>
      </ol>
    </>
  );
}

/** The demo with the stand-in model. */
function ReaderDemo() {
  const { t } = useLang();
  return (
    <>
      <h3>{t('learn.stepThroughIt')}</h3>
      <p className="muted small">{t('learn.thisDemoUsesStandIn')}</p>
      <NeuroDemo />
    </>
  );
}

/** Why the model points instead of writing the rows of the board. */
function WhyPoints() {
  const { t } = useLang();
  return (
    <>
      <h3>{t('learn.whyModelPointsInsteadOf')}</h3>
      <p>{t('learn.firstVersionAskedModelTo')}</p>
      <DataTable
        head={[t('learn.methodGemini35Flash'), t('learn.screenshot4Stones'), t('learn.photo28Stones')]}
        rows={[
          [t('learn.write15Rows'), t('learn.pointsWrong7To8'), t('learn.pointsWrong34To37')],
          [t('learn.pointHomography'), t('learn.everyPointRightInMost'), t('learn.pointsWrong0To4')],
        ]}
      />
      <p className="muted small">{t('learn.countedOverAll225Points')}</p>
    </>
  );
}

/** Which mistakes are found, and which are not. */
function WhatGatesCatch() {
  const { t } = useLang();
  return (
    <>
      <h3>{t('learn.whatGatesCatchAndWhat')}</h3>
      <DataTable
        head={[t('learn.modelMistake'), t('learn.example'), t('learn.caught')]}
        rows={[
          [t('learn.wrongAnswerFormat'), t('learn.notJsonCornerMissingNumber'), t('learn.gate1Passed')],
          [t('learn.wrongCorners'), t('learn.crossedOrTooSmallTo'), t('learn.gate2Passed')],
          [t('learn.clearlyMisplacedPoint'), t('learn.betweenLinesOffBoardTwo'), t('learn.gate2Passed')],
          [t('learn.oneStoneReadAsWrong'), t('learn.blackTakenForWhite'), t('learn.gate3AlwaysBlackAnd')],
          [t('learn.oneStoneMissed'), t('learn.stoneAtEdgeNotSeen'), t('learn.sometimesGate3CatchesIt')],
          [t('learn.pointedLittleOff'), t('learn.offsetRange'), t('learn.passesRingedInOrangeFor')],
          [t('learn.wrongButStillLegal'), t('learn.pointedSoFarOffIt'), t('learn.secondReadingCroppedToBoard')],
        ]}
      />
      <p>{t('learn.lastRowIsSameLimit')}</p>
    </>
  );
}

/** The same idea in the course's lab. */
function ComparedWithZ3() {
  const { t } = useLang();
  return (
    <>
      <h3>{t('learn.comparedWithLlmZ3')}</h3>
      <DataTable
        hasRowNames
        head={[t('learn.step'), t('learn.llmZ3LegalQuestions'), t('learn.thisSiteReadingBoard')]}
        rows={[
          [t('learn.translate'), t('learn.llmTurnsStoryIntoFacts'), t('learn.modelPointsAtCornersAnd')],
          [t('common.gate1'), t('learn.syntaxAndSignatureOfFacts'), t('learn.jsonInAgreedSchema')],
          [
            t('learn.buildFormalModel'),
            t('learn.factsBecomeLogicFormulasFor'),
            t('learn.cornersHomographyIntersections'),
          ],
          [t('learn.check'), t('learn.z3ProvesTrueFalseOr'), t('learn.gate2GeometryAndGate')],
          [t('boardReader.feedback'), t('learn.tellLlmWhichFactsAre'), t('learn.tellModelWhichStoneOr')],
          [t('learn.consistencyTest'), t('learn.askSameQuestionInDifferent'), t('learn.readPictureAgainCroppedTo')],
          [t('learn.limit'), t('learn.madeUpFactPassesEvery'), t('learn.misplacedStoneThatIsStill')],
        ]}
      />
      <p className="muted small">{t('learn.noModelWasTrainedOr')}</p>
      <div className="hero-actions">
        <Link to="/analyze" className="btn primary">
          {t('learn.tryReadingBoardFromPicture')}
        </Link>
      </div>
    </>
  );
}
