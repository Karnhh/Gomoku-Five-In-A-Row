// The sections of the manual.
import { Link } from 'react-router-dom';
import { ExternalLink } from '../components/ExternalLink.tsx';
import { type MessageKey, useLang } from '../i18n/index.tsx';
import { ONLINE_ENABLED } from '../online/flag.ts';

/** A button's own label, so the manual always names it the way the page does. */
function ButtonName({ text }: { text: MessageKey }) {
  const { t } = useLang();
  return <span className="ui">{t(text)}</span>;
}

/** The name of another page, which leads there. */
function PageLink({ to, name }: { to: string; name: MessageKey }) {
  const { t } = useLang();
  return (
    <Link className="inline-link" to={to}>
      {t(name)}
    </Link>
  );
}

/** The menu. */
export function GettingAround() {
  const { t } = useLang();
  return (
    <section className="t-section" id="nav">
      <h2>{t('manual.gettingAround')}</h2>
      <p>{t('manual.selectGomokuToReturnHome')}</p>
    </section>
  );
}

/** How the game is played. */
export function Rules() {
  const { t } = useLang();
  return (
    <section className="t-section" id="rules">
      <h2>{t('manual.rules')}</h2>
      <ul className="t-list">
        <li>{t('manual.boardHas1515Lines')}</li>
        <li>{t('manual.blackMovesFirstThenPlayers')}</li>
        <li>{t('manual.firstToLineUpFive')}</li>
        <li>{t('manual.ifSingleMoveMakesLine')}</li>
        <li>{t('manual.ifBoardFillsUpWith')}</li>
      </ul>
      <p className="muted small">{t('manual.pointsAreNamedByColumn')}</p>
    </section>
  );
}

/** The ways to play. */
export function GameModes() {
  const { t } = useLang();
  return (
    <section className="t-section" id="play">
      <h2>{t('manual.gameModes')}</h2>
      <p>{t('manual.choosePlayerCountOrOnline')}</p>

      <p>{t('manual.choose2PlayersToTake')}</p>
      <LocalGameHelp />
      <OnlineHelp />
      <MultiplayerHelp />
    </section>
  );
}

/** Games on one device, also against the bot. */
function LocalGameHelp() {
  const { t, rich } = useLang();
  return (
    <>
      <h3 id="before">{t('manual.beforeGame')}</h3>
      <ol className="steps">
        <li>{rich('manual.chooseWhetherPlayer1Or', { label: t('common.whoMovesFirst') })}</li>
        <li>{rich('manual.eachPlayersTotalTimeFor', { label: t('common.totalThinkingTimePerPlayer') })}</li>
        <li>{rich('manual.guardsAgainstMisTapsUseful')}</li>
        <li>{rich('manual.pointMouseOrHoldApple')}</li>
        <li>{rich('manual.seeBelow')}</li>
        <li>{rich('manual.pressStartGame', { startGame: <ButtonName text="common.startGame" /> })}</li>
      </ol>
      <h3 id="during">{t('manual.duringGame')}</h3>
      <ul className="t-list">
        <li>{rich('manual.tapIntersectionOnceToSee', { confirm: t('common.tapTwiceToConfirmMove') })}</li>
        <li>{rich('manual.onlySideToMoveLoses')}</li>
        <li>{rich('manual.takesBackOneMoveEven', { undo: <ButtonName text="common.undo" /> })}</li>
        <li>{rich('manual.sideToMoveResigns', { resign: <ButtonName text="common.resign" /> })}</li>
        <li>
          {rich('manual.startsAgainWithSameSettings', { newGame: <ButtonName text="common.newGame" /> })}
          {t('common.separator')}
          {rich('manual.goesBackToSetupScreen', { settings: <ButtonName text="common.settings" /> })}
        </li>
        <li>{t('manual.onceYouHavePlayedMove')}</li>
        <li>{rich('manual.opensCurrentBoardOnAnalyze')}</li>
      </ul>
      <h3 id="bot">{t('manual.playAgainstBot')}</h3>
      <p>{t('manual.choosePlayVsBotAnd')}</p>
      <h3 id="advice">{t('manual.nextMoveAdviceDuringPlay')}</h3>
      <p>{t('manual.tickShowNextMoveAdvice')}</p>
      <p className="muted small">{t('manual.bothPlayersSeeSameAdvice')}</p>
    </>
  );
}

/** Rooms for two. */
function OnlineHelp() {
  const { t } = useLang();
  return (
    <>
      {ONLINE_ENABLED ? (
        <>
          <h3 id="online">{t('manual.twoPlayerOnlineRooms')}</h3>
          <div className="callout note">{t('manual.goToPlayOnlineCreate')}</div>
          <ul className="t-list">
            <li>{t('manual.onlyYouSeeYourMove')}</li>
            <li>{t('manual.tapAskForTimeOut')}</li>
            <li>{t('manual.whenBothOfYouAgree')}</li>
          </ul>
          <p className="muted small">{t('manual.onlineGamesRecordMovesTiming')}</p>
        </>
      ) : (
        <div className="callout note">{t('manual.onlineRoomsAreCurrentlyUnavailable')}</div>
      )}
    </>
  );
}

/** Games for three to eight. */
function MultiplayerHelp() {
  const { t, rich } = useLang();
  return (
    <>
      <h3 id="multi">{t('manual.playThreeToEight')}</h3>
      <p>{t('manual.pressThreeToEightPlayers')}</p>
      <p>{t('manual.beforeStartingGameOrCreating')}</p>
      <ul className="t-list">
        <li>{rich('manual.showsEachStonesPlayerNumber')}</li>
        <li>{rich('manual.worksAsInTwoPlayer')}</li>
        <li>
          {rich('manual.onOneDeviceThereAre', {
            undo: <ButtonName text="common.undo" />,
            newGame: <ButtonName text="common.newGame" />,
            settings: <ButtonName text="common.settings" />,
          })}
        </li>
      </ul>
      {ONLINE_ENABLED && (
        <>
          <div className="callout note">{t('manual.chooseSeparateDevicesOnlineCreate')}</div>
          <ul className="t-list">
            <li>{t('manual.ifSeatsAreStillOpen')}</li>
            <li>{t('manual.thereAreNoTakeBacks')}</li>
            <li>{t('manual.inUntimedRoomIfYoure')}</li>
            <li>{t('manual.selectWithdrawFromGameTo')}</li>
            <li>{t('manual.afterGameEndsEveryoneMust')}</li>
          </ul>
        </>
      )}
    </>
  );
}

/** The analysis page. */
export function AnalyzeHelp() {
  const { t, rich } = useLang();
  return (
    <section className="t-section" id="next">
      <h2>{t('manual.analyze')}</h2>
      <p>{t('manual.analyzeMenuLetsYouSet')}</p>
      <p>{t('manual.openBoardToolsToClear')}</p>
      <ol className="steps">
        <li>{rich('manual.pickBlackOrWhiteTo', { label: t('common.adviceFor') })}</li>
        <li>{rich('manual.alternatePlacesBlackAndWhite', { label: t('common.setUp') })}</li>
        <li>{t('manual.clickStoneToRemoveIt')}</li>
        <li>{rich('manual.openSuggestionSettingsToAdjust', { label: t('common.timeLimit') })}</li>
        <li>{rich('manual.orClickRowInList', { play: <ButtonName text="manual.play" /> })}</li>
      </ol>
      <ul className="t-list">
        <li>{rich('manual.circlesOnBoardDarkerMeans', { label: t('common.showMoveRankings') })}</li>
        <li>{rich('manual.placeOpponentsRealMoveOr')}</li>
        <li>
          {rich('manual.inPhotoChooseDropOr', { label: t('common.importBoardFromPicture') })}
          <details>
            <summary>{t('manual.cameraTipsAndCheckingResult')}</summary>
            <p>{t('manual.allowCameraAccessAndShoot')}</p>
            <p>{t('manual.checkThatBlueGridLines')}</p>
          </details>
        </li>
        <li>
          {rich('manual.useItWhenSideTo', { swapTurn: <ButtonName text="common.swapTurn" /> })}
          {t('common.separator')}
          {rich('manual.loadsSamplePosition', { sample: <ButtonName text="common.sample" /> })}
        </li>
      </ul>
    </section>
  );
}

/** What the numbers of the engine mean. */
export function Scores() {
  const { t, rich } = useLang();
  return (
    <section className="t-section" id="score">
      <h2>{t('manual.readingScore')}</h2>
      <ul className="t-list">
        <li>{t('manual.scoreIsFromPointOf')}</li>
        <li>{t('manual.positiveMeansAheadNegativeMeans')}</li>
        <li>
          {rich('manual.meanForcedWinOrLoss', {
            win: <b className="mono">{t('analyze.win')}</b>,
            loss: <b className="mono">{t('analyze.loss')}</b>,
          })}
        </li>
        <li>{t('manual.numberHasNoUnitIt')}</li>
        <li>{t('manual.lineUnderScoreGivesDepth')}</li>
      </ul>
      <div className="callout note">{t('manual.adviceIsEstimateNotProven')}</div>
    </section>
  );
}

/** The game tree of the analysis page. */
export function TreeHelp() {
  const { t } = useLang();
  return (
    <section className="t-section" id="tree">
      <h2>{t('manual.gameTree')}</h2>
      <p>{t('manual.onAnalyzePageGameTree')}</p>
      <ul className="t-list">
        <li>{t('manual.upwardTriangleIsMaxSide')}</li>
        <li>{t('manual.dashedBoxMarkedCutIs')}</li>
        <li>{t('common.thickLineIsBestPlay')}</li>
        <li>{t('manual.clickNodeToPreviewIts')}</li>
        <li>{t('manual.movesPerNodeSetsHow')}</li>
      </ul>
    </section>
  );
}

/** What the other pages are for. */
export function OtherPages() {
  const { t, rich } = useLang();
  return (
    <section className="t-section" id="other">
      <h2>{t('manual.otherPages')}</h2>
      <ul className="t-list">
        <li>
          {rich('manual.shapesWorthKnowingSuchAs', {
            patterns: <PageLink to="/patterns" name="common.patterns" />,
          })}
        </li>
        <li>
          {rich('manual.explainsHowAdvisorThinksWith', {
            theory: <PageLink to="/theory" name="common.theory" />,
          })}
        </li>
        <li>
          {rich('manual.whereContentComesFrom', {
            references: <PageLink to="/references" name="common.references" />,
          })}
        </li>
        <li>{t('manual.useGlobeButtonAtTop')}</li>
        <li>{t('manual.useThemeButtonToChoose')}</li>
      </ul>
    </section>
  );
}

/** What the site records. */
export function Privacy() {
  const { t } = useLang();
  return (
    <section className="t-section" id="privacy">
      <h2>{t('manual.whatSiteRecords')}</h2>
      <p>{t('manual.localGamesAndMoveSuggestions')}</p>
      <h3 id="recorded">{t('manual.whatIsRecordedOnlineGames')}</h3>
      <ul className="t-list">
        <li>{t('manual.everyStonePlacedPointColor')}</li>
        <li>{t('manual.useOfNextMoveAdvice')}</li>
        <li>{t('manual.eventLogCoversRoomCreation')}</li>
        <li>{t('manual.bothRoomTypesRecordTime')}</li>
      </ul>
      <h3 id="room-data">{t('manual.roomDataAndGameHistory')}</h3>
      <p>{t('manual.serverKeepsReadinessInRoom')}</p>
      <p>{t('manual.eventLogsAndGameSummaries')}</p>
      <h3 id="pictures">{t('manual.boardPictures')}</h3>
      <p>{t('manual.openingPhotoChecksServiceAvailability')}</p>
      <p>
        {t('manual.picturesAreNotSavedIn')}{' '}
        <ExternalLink to="https://ai.google.dev/gemini-api/terms">{t('manual.googlesTerms')}</ExternalLink>
      </p>
      <h3 id="storage">{t('manual.browserStorageAndConnections')}</h3>
      <p>{t('manual.yourBrowserTriesToRemember')}</p>
      <p>{t('manual.serverUsesValueDerivedFrom')}</p>
      <p>{t('manual.countryIsNotSaved')}</p>
      {!ONLINE_ENABLED && <div className="callout note">{t('manual.onlinePlayIsOffThis')}</div>}
    </section>
  );
}

/** Questions that come up often. */
export function Questions() {
  const { t } = useLang();
  return (
    <section className="t-section" id="faq">
      <h2>{t('manual.faq')}</h2>
      <h3 id="same-score">{t('manual.whyDoesScoreOfSame')}</h3>
      <p>{t('manual.scoreDependsOnDepthReached')}</p>
      <h3 id="far-points">{t('manual.whyDoesAdvisorNeverSuggest')}</h3>
      <p>{t('manual.itOnlyConsidersPointsWithin')}</p>
      <h3 id="more-time">{t('manual.whyDoesMuchMoreTime')}</h3>
      <p>{t('manual.eachExtraPlyCostsSeveral')}</p>
      <h3 id="reload">{t('manual.isMyGameKeptIf')}</h3>
      <p>{t('manual.noLocalGameIsNot')}</p>
      <div className="hero-actions">
        <Link to="/play" className="btn primary">
          {t('manual.startPlaying')}
        </Link>
        <Link to="/analyze" className="btn">
          {t('manual.goToAnalyze')}
        </Link>
      </div>
    </section>
  );
}
