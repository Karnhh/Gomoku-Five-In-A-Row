// The 3–8 player page (/multi): the same 15×15 board, one color per player,
// turns in order 1, 2, …, n, and the first five in a row wins. Played on one
// device here, or across devices through an online room (MultiRoom.tsx). The
// next-move helper is the paranoid α–β search (ai/game-playing/multi.ts).
import { Link, useSearchParams } from 'react-router-dom';
import { MAX_PLAYERS, MIN_PLAYERS } from '@gomoku/shared/multi';
import { Check } from '../components/Check.tsx';
import { ChoiceField, MinutesField } from '../components/ChoiceField.tsx';
import { GameSettings } from '../components/GameSettings.tsx';
import { StoneChip } from '../components/StoneChip.tsx';
import { Modes } from '../components/Studio.tsx';
import { useColorName } from '../components/useColorName.ts';
import { everyPlayer } from '../data/stones.ts';
import { useLang } from '../i18n/index.tsx';
import { MoveChecks } from '../local/MoveChecks.tsx';
import { expireMultiplayerTurn, multiplayerClock, startMultiplayerGame } from '../local/multiplayerGame.ts';
import { MultiplayerScreen } from '../local/MultiplayerScreen.tsx';
import type { MultiplayerSettings } from '../local/MultiplayerScreen.tsx';
import { useLocalGame } from '../local/useLocalGame.ts';
import { MOVE_SETTINGS, useSettings } from '../local/useSettings.ts';
import { ONLINE_ENABLED } from '../online/flag.ts';
import MultiLobby from '../online/MultiLobby.tsx';

/** Choices made before the game. */
interface Settings extends MultiplayerSettings {
  players: number;
  minutes: number;
}

/** What is set at first. */
const DEFAULTS: Settings = { ...MOVE_SETTINGS, players: 4, minutes: 0, numbers: true };
const CLOCK_RULES = { expire: expireMultiplayerTurn, clock: multiplayerClock };
/** The player counts offered: 3 to 8. */
const COUNTS = everyPlayer(MAX_PLAYERS).filter((count) => count >= MIN_PLAYERS);

/** The 3–8 player page: choose the number of players, then play on one device or create an online room. */
export default function MultiPlay() {
  const [settings, change] = useSettings(DEFAULTS);
  const local = useLocalGame(CLOCK_RULES);
  const { game } = local;
  const start = () => local.start((now) => startMultiplayerGame(settings.players, settings.minutes, now));
  if (game) return <MultiplayerScreen {...{ local, game, settings, change }} onStart={start} />;
  return <MultiSetup {...{ settings, change }} onStart={start} />;
}

interface SetupProps {
  settings: Settings;
  change: (some: Partial<Settings>) => void;
  onStart: () => void;
}

/** Before a game. */
function MultiSetup({ settings, change, onStart }: SetupProps) {
  const { t } = useLang();
  const [params] = useSearchParams();
  const lobby = ONLINE_ENABLED && <MultiLobby players={settings.players} minutes={settings.minutes} />;
  // from "Create a room for 3–8 players": on a phone the first card is the one on screen
  const onlineFirst = params.has('online');
  return (
    <main className="page play-setup multi-setup">
      <h1>{t('common.startNewGame')}</h1>
      <Modes mode="multi" />
      <PlayerCount settings={settings} change={change} />
      <div className="setup-grid">
        {onlineFirst && lobby}
        <section className="card setup-card">
          <h2>{t('multiplayer.oneDevice')}</h2>
          <p className="muted">{t('multiplayer.takeTurnsOnThisDevice')}</p>
          <button className="btn primary big" onClick={onStart}>
            {t('multiplayer.startPlayerGame', { players: settings.players })}
          </button>
          {/* the extras sit under the main button, level with the room-code row beside it */}
          <div className="card-extra">
            <GameSettings>
              <Check checked={settings.numbers} onChange={(numbers) => change({ numbers })}>
                {t('multiplayer.showPlayerNumbersOnStones')}
              </Check>
              <MoveChecks settings={settings} change={change} />
            </GameSettings>
          </div>
        </section>
        {!onlineFirst && lobby}
        <details className="card setup-card">
          <summary>{t('multiplayer.howMultiplayerAdviceWorks')}</summary>
          <p className="muted">{t('multiplayer.minimaxAndAlphaBetaOn')}</p>
          <p className="muted small">{t('multiplayer.itWatchesForThreatsFrom')}</p>
          <Link className="btn sm" to="/play">
            {t('multiplayer.backToTwoPlayers')}
          </Link>
        </details>
      </div>
    </main>
  );
}

/** How many play, with which colors and how much time. */
function PlayerCount({ settings: { players, minutes }, change }: Omit<SetupProps, 'onStart'>) {
  const { t, num } = useLang();
  const colorName = useColorName();
  return (
    <section className="card setup-card multi-count">
      <ChoiceField
        className="player-count-options"
        label={t('multiplayer.numberOfPlayers')}
        options={COUNTS.map((count) => [count, num(count)])}
        value={players}
        onChange={(count) => change({ players: count })}
      />
      <MinutesField minutes={minutes} onChange={(time) => change({ minutes: time })}>
        {minutes > 0 && <p className="muted small">{t('multiplayer.yourClockRunsOnYour')}</p>}
      </MinutesField>
      <ol className="multi-roster" aria-label={t('multiplayer.eachPlayersColor')}>
        {everyPlayer(players).map((player) => (
          <li key={player}>
            <StoneChip player={player} small /> {t('multiplayer.player', { player })}
            {t('common.separator')}
            {colorName(player)}
          </li>
        ))}
      </ol>
    </section>
  );
}
