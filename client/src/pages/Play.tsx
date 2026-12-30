// The play page (/play): a two-player game on one device or against the bot,
// the online lobby for two-player rooms, and the way to the 3–8 player mode.
import { useSearchParams } from 'react-router-dom';
import { USUAL_MINUTES } from '@gomoku/shared/room';
import { PLAYERS } from '@gomoku/shared/rules';
import { ChoiceField, MinutesField } from '../components/ChoiceField.tsx';
import { GameSettings } from '../components/GameSettings.tsx';
import OnlineLobby from '../components/OnlineLobby.tsx';
import { Modes } from '../components/Studio.tsx';
import { useLang } from '../i18n/index.tsx';
import { BOT_DIFFICULTIES } from '../local/botDifficulty.ts';
import type { BotDifficulty } from '../local/botDifficulty.ts';
import { MoveChecks } from '../local/MoveChecks.tsx';
import { expireTwoPlayerTurn, startTwoPlayerGame, twoPlayerClock } from '../local/twoPlayerGame.ts';
import { TwoPlayerScreen } from '../local/TwoPlayerScreen.tsx';
import { useDifficultyNames } from '../local/useDifficultyNames.ts';
import { useLocalGame } from '../local/useLocalGame.ts';
import { MOVE_SETTINGS, useSettings } from '../local/useSettings.ts';
import type { MoveSettings } from '../local/useSettings.ts';
import { ONLINE_ENABLED } from '../online/flag.ts';

/** Choices made before the game. */
interface Settings extends MoveSettings {
  /** who plays black: player 1, player 2, or a coin toss */
  first: 'p1' | 'p2' | 'random';
  difficulty: BotDifficulty;
  /** thinking time per player in minutes; 0 = no clock */
  minutes: number;
}

/** What is set at first. */
const DEFAULTS: Settings = { ...MOVE_SETTINGS, first: 'random', difficulty: 'medium', minutes: USUAL_MINUTES };
const CLOCK_RULES = { expire: expireTwoPlayerTurn, clock: twoPlayerClock };

/** Which game the page offers. */
type Mode = 'local' | 'online' | 'bot';

/** The mode in the address of the page. */
function modeOf(params: URLSearchParams): Mode {
  if (ONLINE_ENABLED && params.has('online')) return 'online';
  return params.has('bot') ? 'bot' : 'local';
}

/** Which player (0 or 1) gets black. */
function whoIsBlack(first: Settings['first']): 0 | 1 {
  if (first === 'random') return Math.random() < 1 / PLAYERS.length ? 0 : 1;
  return first === 'p1' ? 0 : 1;
}

/** The play page: a local two-player game, or the lobbies for online play. */
export default function Play() {
  const [params] = useSearchParams();
  const mode = modeOf(params);
  const [settings, change] = useSettings(DEFAULTS);
  const local = useLocalGame(CLOCK_RULES);
  const { game } = local;

  function start() {
    const { first, minutes } = settings;
    const bot = game?.bot ?? mode === 'bot';
    local.start((now) => startTwoPlayerGame({ bot, blackIs: whoIsBlack(first), minutes }, now));
  }

  if (game) return <TwoPlayerScreen {...{ local, game, settings, change }} onStart={start} />;
  return <PlaySetup {...{ mode, settings, change }} onStart={start} />;
}

interface SetupProps {
  mode: Mode;
  settings: Settings;
  change: (some: Partial<Settings>) => void;
  onStart: () => void;
}

/** Before a game. */
function PlaySetup({ mode, ...setup }: SetupProps) {
  const { t } = useLang();
  return (
    <main className="page play-setup">
      <h1>{t('common.startNewGame')}</h1>
      <Modes mode={mode} />
      {mode === 'online' ? <OnlineLobby /> : <LocalSetup isBot={mode === 'bot'} {...setup} />}
    </main>
  );
}

/** The card for a game on this device, against a friend or the bot. */
function LocalSetup({ isBot, settings, change, onStart }: Omit<SetupProps, 'mode'> & { isBot: boolean }) {
  const { t } = useLang();
  const difficultyNames = useDifficultyNames();
  return (
    <section className="card setup-card">
      <h2>{isBot ? t('play.playAgainstBot') : t('play.passAndPlay')}</h2>
      <p className="muted">{isBot ? t('play.botPicksFromItsTop') : t('play.takeTurnsOnThisDevice')}</p>
      {isBot && (
        <ChoiceField
          label={t('play.difficulty')}
          options={BOT_DIFFICULTIES.map((level) => [level, difficultyNames[level]])}
          value={settings.difficulty}
          onChange={(difficulty) => change({ difficulty })}
        />
      )}
      <GameSettings minutes={settings.minutes}>
        <ChoiceField
          label={t('common.whoMovesFirstPlaysBlack')}
          options={[
            ['p1', isBot ? t('play.youFirst') : t('play.player1First')],
            ['p2', isBot ? t('play.botFirst') : t('play.player2First')],
            ['random', t('common.random')],
          ]}
          value={settings.first}
          onChange={(first) => change({ first })}
        />
        <MinutesField minutes={settings.minutes} onChange={(minutes) => change({ minutes })} />
        <MoveChecks settings={settings} change={change} />
      </GameSettings>
      <button className="btn primary big" onClick={onStart}>
        {t('common.startGame')}
      </button>
    </section>
  );
}
