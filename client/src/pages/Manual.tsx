// The user manual (/manual): how to use each page and what online games record (#privacy).
import { useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { plainSpaces } from '@gomoku/shared/text';
import { Contents } from '../components/Studio.tsx';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { type MessageKey, useLang } from '../i18n/index.tsx';

const searchable = (text: string) => plainSpaces(text).trim().toLowerCase();

/** Index the translated sections after they render. Typing only filters this small list. */
function HelpSearch({ items }: { items: [string, string][] }) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [sections, setSections] = useState<string[]>([]);
  useLayoutEffect(() => {
    setSections(items.map(([id]) => searchable(document.getElementById(id)?.textContent ?? '')));
  }, [items]);
  const term = searchable(query);
  const matches = term ? items.filter((_, i) => sections[i]?.includes(term)) : items;
  return (
    <>
      <input
        type="search"
        className="help-search"
        value={query}
        placeholder={t('manual.searchHelp')}
        aria-label={t('manual.searchHelp')}
        onChange={(e) => setQuery(e.target.value)}
      />
      <nav className="toc" aria-label={t('manual.helpTopics')}>
        <span role="status" className={matches.length ? 'sr-only' : undefined}>
          {term &&
            (matches.length
              ? t('manual.matchingTopicMatchingTopics', { topics: matches.length })
              : t('manual.noMatchingTopics'))}
        </span>
        {matches.map(([id, label]) => (
          <a href={'#' + id} key={id}>
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}

/** The user manual. */
export default function Manual() {
  const { t } = useLang();
  /** A button's own label, so the manual always names it the way the page does. */
  const U = ({ text }: { text: MessageKey }) => <span className="ui">{t(text)}</span>;
  const toc: [string, string][] = [
    ['nav', t('manual.gettingAround')],
    ['rules', t('manual.rules')],
    ['play', t('manual.playWithFriend')],
    ['next', t('manual.analyze')],
    ['score', t('manual.readingScore')],
    ['tree', t('manual.gameTree')],
    ['other', t('manual.otherPages')],
    ['privacy', t('manual.whatSiteRecords')],
    ['faq', t('manual.faq')],
  ];
  return (
    <main className="page manual-page">
      <h1>{t('manual.helpCenter')}</h1>
      <HelpSearch items={toc} />
      <Contents items={toc} />

      <section className="t-section" id="nav">
        <h2>{t('manual.gettingAround')}</h2>
        <p>{t('manual.selectGomokuToReturnHome')}</p>
      </section>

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

      <section className="t-section" id="play">
        <h2>{t('manual.playWithFriend')}</h2>
        <p>{t('manual.choosePlayerCountOrOnline')}</p>

        <p>{t('manual.choose2PlayersToTake')}</p>
        <h3>{t('manual.beforeGame')}</h3>
        <ol className="steps">
          <li>
            <b>{t('common.whoMovesFirst')}</b> {t('manual.chooseWhetherPlayer1Or')}
          </li>
          <li>
            <b>{t('common.thinkingTime')}</b> {t('manual.eachPlayersTotalTimeFor')}
          </li>
          <li>
            <b>{t('manual.tapTwiceToConfirm')}</b> {t('manual.guardsAgainstMisTapsUseful')}
          </li>
          <li>
            <b>{t('manual.seeBeforeYouPlace')}</b> {t('manual.pointMouseOrHoldApple')}
          </li>
          <li>
            <b>{t('manual.nextMoveAdvice')}</b> {t('manual.seeBelow')}
          </li>
          <li>
            {t('manual.press')} <U text="common.startGame" />
          </li>
        </ol>
        <h3>{t('manual.duringGame')}</h3>
        <ul className="t-list">
          <li>
            <b>{t('manual.placingStone')}</b> {t('manual.tapIntersectionOnceToSee')}
          </li>
          <li>
            <b>{t('manual.clock')}</b> {t('manual.onlySideToMoveLoses')}
          </li>
          <li>
            <U text="common.undo" /> {t('manual.takesBackOneMoveEven')}
          </li>
          <li>
            <U text="common.resign" /> {t('manual.sideToMoveResigns')}
          </li>
          <li>
            <U text="common.newGame" /> {t('manual.startsAgainWithSameSettings')} · <U text="common.settings" />{' '}
            {t('manual.goesBackToSetupScreen')}
          </li>
          <li>{t('manual.onceYouHavePlayedMove')}</li>
          <li>
            <b>{t('manual.analyzeThisPosition')}</b> {t('manual.opensCurrentBoardOnAnalyze')}
          </li>
        </ul>
        <h3>{t('manual.playAgainstBot')}</h3>
        <p>{t('manual.choosePlayVsBotAnd')}</p>
        <h3>{t('manual.nextMoveAdviceDuringPlay')}</h3>
        <p>{t('manual.tickShowNextMoveAdvice')}</p>
        <p className="muted small">{t('manual.bothPlayersSeeSameAdvice')}</p>
        {ONLINE_ENABLED ? (
          <>
            <h3>{t('manual.twoPlayerOnlineRooms')}</h3>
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

        <h3>{t('manual.playThreeToEight')}</h3>
        <p>{t('manual.pressThreeToEightPlayers')}</p>
        <p>{t('manual.beforeStartingGameOrCreating')}</p>
        <ul className="t-list">
          <li>
            <b>{t('manual.numbersOnStones')}</b> {t('manual.showsEachStonesPlayerNumber')}
          </li>
          <li>
            <b>{t('manual.nextMoveAdvice')}</b> {t('manual.worksAsInTwoPlayer')}
          </li>
          <li>
            {t('manual.onOneDeviceThereAre')} <U text="common.undo" />
            {t('manual.listComma')}
            <U text="common.newGame" /> {t('common.and')} <U text="common.settings" />{' '}
            {t('manual.undoKeepsTimeAlreadySpent')}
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
      </section>

      <section className="t-section" id="next">
        <h2>{t('manual.analyze')}</h2>
        <p>{t('manual.analyzeMenuLetsYouSet')}</p>
        <p>{t('manual.openBoardToolsToClear')}</p>
        <ol className="steps">
          <li>
            <b>{t('common.adviceFor')}</b> {t('manual.pickBlackOrWhiteTo')}
          </li>
          <li>
            <b>{t('common.setUp')}</b> {t('manual.alternatePlacesBlackAndWhite')}
          </li>
          <li>{t('manual.clickStoneToRemoveIt')}</li>
          <li>
            <b>{t('common.timeLimit')}</b> {t('manual.openSuggestionSettingsToAdjust')}
          </li>
          <li>
            {t('manual.press')} <U text="manual.play" /> {t('manual.orClickRowInList')}
          </li>
        </ol>
        <ul className="t-list">
          <li>
            <b>{t('common.showMoveRankings')}</b> {t('manual.circlesOnBoardDarkerMeans')}
          </li>
          <li>
            <b>{t('manual.whenItIsNotYour')}</b> {t('manual.placeOpponentsRealMoveOr')}
          </li>
          <li>
            <b>{t('common.importBoardFromPicture')}</b> {t('manual.inPhotoChooseDropOr')}
            <details>
              <summary>{t('manual.cameraTipsAndCheckingResult')}</summary>
              <p>{t('manual.allowCameraAccessAndShoot')}</p>
              <p>{t('manual.checkThatBlueGridLines')}</p>
            </details>
          </li>
          <li>
            <U text="common.swapTurn" /> {t('manual.useItWhenSideTo')} · <U text="common.sample" />{' '}
            {t('manual.loadsSamplePosition')}
          </li>
        </ul>
      </section>

      <section className="t-section" id="score">
        <h2>{t('manual.readingScore')}</h2>
        <ul className="t-list">
          <li>{t('manual.scoreIsFromPointOf')}</li>
          <li>{t('manual.positiveMeansAheadNegativeMeans')}</li>
          <li>
            <b className="mono">WIN</b> / <b className="mono">LOSS</b> {t('manual.meanForcedWinOrLoss')}
          </li>
          <li>{t('manual.numberHasNoUnitIt')}</li>
          <li>{t('manual.lineUnderScoreGivesDepth')}</li>
        </ul>
        <div className="callout note">{t('manual.adviceIsEstimateNotProven')}</div>
      </section>

      <section className="t-section" id="tree">
        <h2>{t('manual.gameTree')}</h2>
        <p>{t('manual.onAnalyzePageGameTree')}</p>
        <ul className="t-list">
          <li>{t('manual.upwardTriangleIsMaxSide')}</li>
          <li>{t('manual.dashedBoxMarkedCutIs')}</li>
          <li>{t('manual.thickLineIsBestPlay')}</li>
          <li>{t('manual.clickNodeToPreviewIts')}</li>
          <li>{t('manual.movesPerNodeSetsHow')}</li>
        </ul>
      </section>

      <section className="t-section" id="other">
        <h2>{t('manual.otherPages')}</h2>
        <ul className="t-list">
          <li>
            <Link className="inline-link" to="/patterns">
              {t('common.patterns')}
            </Link>{' '}
            {t('manual.shapesWorthKnowingSuchAs')}
          </li>
          <li>
            <Link className="inline-link" to="/theory">
              {t('common.theory')}
            </Link>{' '}
            {t('manual.explainsHowAdvisorThinksWith')}
          </li>
          <li>
            <Link className="inline-link" to="/references">
              {t('common.references')}
            </Link>{' '}
            {t('manual.whereContentComesFrom')}
          </li>
          <li>{t('manual.useGlobeButtonAtTop')}</li>
          <li>{t('manual.useThemeButtonToChoose')}</li>
        </ul>
      </section>

      <section className="t-section" id="privacy">
        <h2>{t('manual.whatSiteRecords')}</h2>
        <p>{t('manual.localGamesAndMoveSuggestions')}</p>
        <h3>{t('manual.whatIsRecordedOnlineGames')}</h3>
        <ul className="t-list">
          <li>{t('manual.everyStonePlacedPointColor')}</li>
          <li>{t('manual.useOfNextMoveAdvice')}</li>
          <li>{t('manual.eventLogCoversRoomCreation')}</li>
          <li>{t('manual.bothRoomTypesRecordTime')}</li>
        </ul>
        <h3>{t('manual.roomDataAndGameHistory')}</h3>
        <p>{t('manual.serverKeepsReadinessInRoom')}</p>
        <p>{t('manual.eventLogsAndGameSummaries')}</p>
        <h3>{t('manual.boardPictures')}</h3>
        <p>{t('manual.openingPhotoChecksServiceAvailability')}</p>
        <p>
          {t('manual.picturesAreNotSavedIn')}{' '}
          <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
            {t('manual.googlesTerms')}
          </a>
        </p>
        <h3>{t('manual.browserStorageAndConnections')}</h3>
        <p>{t('manual.yourBrowserTriesToRemember')}</p>
        <p>{t('manual.serverUsesValueDerivedFrom')}</p>
        {!ONLINE_ENABLED && <div className="callout note">{t('manual.onlinePlayIsOffThis')}</div>}
      </section>

      <section className="t-section" id="faq">
        <h2>{t('manual.faq')}</h2>
        <h3>{t('manual.whyDoesScoreOfSame')}</h3>
        <p>{t('manual.scoreDependsOnDepthReached')}</p>
        <h3>{t('manual.whyDoesAdvisorNeverSuggest')}</h3>
        <p>{t('manual.itOnlyConsidersPointsWithin')}</p>
        <h3>{t('manual.whyDoesMuchMoreTime')}</h3>
        <p>{t('manual.eachExtraPlyCostsSeveral')}</p>
        <h3>{t('manual.isMyGameKeptIf')}</h3>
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
    </main>
  );
}
