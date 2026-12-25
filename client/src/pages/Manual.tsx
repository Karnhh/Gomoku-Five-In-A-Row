// The user manual (/manual): how to use each page and what online games record (#privacy).
import { type CSSProperties, useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { plainSpaces, withoutAccents } from '@gomoku/shared/text';
import { Contents } from '../components/Studio.tsx';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { type MessageKey, useLang } from '../i18n/index.tsx';
import { searchKey } from '../i18n/lai-sue-thai/spelling.ts';

const searchable = (text: string, lang: string) => {
  const plain = plainSpaces(text).trim().toLowerCase();
  if (lang === 'vi') return withoutAccents(plain); // often typed without its marks
  return lang === 'th-x-laisue' ? searchKey(plain) : plain;
};

/** A place in the manual that the search can lead to. */
interface Topic {
  id: string;
  label: string;
  /** the section it belongs to, for a heading inside one */
  section?: string;
  /** all its words, ready to compare */
  words: string;
}

/** A section and the headings inside it, each with the text up to the next heading. */
function topicsOf(id: string, label: string, lang: string): Topic[] {
  const topics: Topic[] = [{ id, label, words: '' }];
  for (const part of document.getElementById(id)?.children ?? []) {
    const text = part.textContent ?? '';
    if (part.tagName === 'H3') topics.push({ id: part.id, label: text, section: label, words: '' });
    topics[topics.length - 1].words += text + ' ';
  }
  return topics.map((topic) => ({ ...topic, words: searchable(topic.words, lang) }));
}

/** Index the translated text after it renders. Typing only filters this small list. */
function HelpSearch({ items }: { items: [string, string][] }) {
  const { lang, t } = useLang();
  const [query, setQuery] = useState('');
  const [topics, setTopics] = useState<Topic[]>([]);
  useLayoutEffect(() => {
    setTopics(items.flatMap(([id, label]) => topicsOf(id, label, lang)));
  }, [items, lang]);
  const term = searchable(query, lang);
  const named = (topic: Topic) => searchable(topic.label, lang).includes(term);
  // without a search the sections; with one, first the headings that name what was asked for
  const matches: Pick<Topic, 'id' | 'label' | 'section'>[] = term
    ? topics.filter((topic) => topic.words.includes(term)).sort((a, b) => Number(named(b)) - Number(named(a)))
    : items.map(([id, label]) => ({ id, label }));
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
      <nav
        className="toc"
        aria-label={t('manual.helpTopics')}
        style={{ '--rows': Math.max(1, Math.ceil(matches.length / 2)) } as CSSProperties}
      >
        <span role="status" className={matches.length ? 'sr-only' : undefined}>
          {term &&
            (matches.length
              ? t('manual.matchingTopicMatchingTopics', { topics: matches.length })
              : t('manual.noMatchingTopics'))}
        </span>
        {matches.map(({ id, label, section }) => (
          <a href={'#' + id} key={id}>
            {section && <small>{section} </small>}
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}

/** The user manual. */
export default function Manual() {
  const { t, rich } = useLang();
  /** A button's own label, so the manual always names it the way the page does. */
  const U = ({ text }: { text: MessageKey }) => <span className="ui">{t(text)}</span>;
  const toc: [string, string][] = [
    ['nav', t('manual.gettingAround')],
    ['rules', t('manual.rules')],
    ['play', t('manual.gameModes')],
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
        <h2>{t('manual.gameModes')}</h2>
        <p>{t('manual.choosePlayerCountOrOnline')}</p>

        <p>{t('manual.choose2PlayersToTake')}</p>
        <h3 id="before">{t('manual.beforeGame')}</h3>
        <ol className="steps">
          <li>{rich('manual.chooseWhetherPlayer1Or', { label: t('common.whoMovesFirst') })}</li>
          <li>{rich('manual.eachPlayersTotalTimeFor', { label: t('common.thinkingTime') })}</li>
          <li>{rich('manual.guardsAgainstMisTapsUseful')}</li>
          <li>{rich('manual.pointMouseOrHoldApple')}</li>
          <li>{rich('manual.seeBelow')}</li>
          <li>{rich('manual.pressStartGame', { startGame: <U text="common.startGame" /> })}</li>
        </ol>
        <h3 id="during">{t('manual.duringGame')}</h3>
        <ul className="t-list">
          <li>{rich('manual.tapIntersectionOnceToSee', { confirm: t('common.tapTwiceToConfirmMove') })}</li>
          <li>{rich('manual.onlySideToMoveLoses')}</li>
          <li>{rich('manual.takesBackOneMoveEven', { undo: <U text="common.undo" /> })}</li>
          <li>{rich('manual.sideToMoveResigns', { resign: <U text="common.resign" /> })}</li>
          <li>
            {rich('manual.startsAgainWithSameSettings', { newGame: <U text="common.newGame" /> })}
            {t('common.separator')}
            {rich('manual.goesBackToSetupScreen', { settings: <U text="common.settings" /> })}
          </li>
          <li>{t('manual.onceYouHavePlayedMove')}</li>
          <li>{rich('manual.opensCurrentBoardOnAnalyze')}</li>
        </ul>
        <h3 id="bot">{t('manual.playAgainstBot')}</h3>
        <p>{t('manual.choosePlayVsBotAnd')}</p>
        <h3 id="advice">{t('manual.nextMoveAdviceDuringPlay')}</h3>
        <p>{t('manual.tickShowNextMoveAdvice')}</p>
        <p className="muted small">{t('manual.bothPlayersSeeSameAdvice')}</p>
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

        <h3 id="multi">{t('manual.playThreeToEight')}</h3>
        <p>{t('manual.pressThreeToEightPlayers')}</p>
        <p>{t('manual.beforeStartingGameOrCreating')}</p>
        <ul className="t-list">
          <li>{rich('manual.showsEachStonesPlayerNumber')}</li>
          <li>{rich('manual.worksAsInTwoPlayer')}</li>
          <li>
            {rich('manual.onOneDeviceThereAre', {
              undo: <U text="common.undo" />,
              newGame: <U text="common.newGame" />,
              settings: <U text="common.settings" />,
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
      </section>

      <section className="t-section" id="next">
        <h2>{t('manual.analyze')}</h2>
        <p>{t('manual.analyzeMenuLetsYouSet')}</p>
        <p>{t('manual.openBoardToolsToClear')}</p>
        <ol className="steps">
          <li>{rich('manual.pickBlackOrWhiteTo', { label: t('common.adviceFor') })}</li>
          <li>{rich('manual.alternatePlacesBlackAndWhite', { label: t('common.setUp') })}</li>
          <li>{t('manual.clickStoneToRemoveIt')}</li>
          <li>{rich('manual.openSuggestionSettingsToAdjust', { label: t('common.timeLimit') })}</li>
          <li>{rich('manual.orClickRowInList', { play: <U text="manual.play" /> })}</li>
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
            {rich('manual.useItWhenSideTo', { swapTurn: <U text="common.swapTurn" /> })}
            {t('common.separator')}
            {rich('manual.loadsSamplePosition', { sample: <U text="common.sample" /> })}
          </li>
        </ul>
      </section>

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

      <section className="t-section" id="other">
        <h2>{t('manual.otherPages')}</h2>
        <ul className="t-list">
          <li>
            {rich('manual.shapesWorthKnowingSuchAs', {
              patterns: (
                <Link className="inline-link" to="/patterns">
                  {t('common.patterns')}
                </Link>
              ),
            })}
          </li>
          <li>
            {rich('manual.explainsHowAdvisorThinksWith', {
              theory: (
                <Link className="inline-link" to="/theory">
                  {t('common.theory')}
                </Link>
              ),
            })}
          </li>
          <li>
            {rich('manual.whereContentComesFrom', {
              references: (
                <Link className="inline-link" to="/references">
                  {t('common.references')}
                </Link>
              ),
            })}
          </li>
          <li>{t('manual.useGlobeButtonAtTop')}</li>
          <li>{t('manual.useThemeButtonToChoose')}</li>
        </ul>
      </section>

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
          <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
            {t('manual.googlesTerms')}
          </a>
        </p>
        <h3 id="storage">{t('manual.browserStorageAndConnections')}</h3>
        <p>{t('manual.yourBrowserTriesToRemember')}</p>
        <p>{t('manual.serverUsesValueDerivedFrom')}</p>
        <p>{t('manual.countryIsNotSaved')}</p>
        {!ONLINE_ENABLED && <div className="callout note">{t('manual.onlinePlayIsOffThis')}</div>}
      </section>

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
    </main>
  );
}
