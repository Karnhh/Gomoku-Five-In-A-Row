// The play page (/play): a two-player game on one device (clock, undo, advice),
// the online lobby for two-player rooms, and the way to the 3–8 player mode.
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { boardFromMoves, cellLabel } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import OnlineLobby from '../components/OnlineLobby.tsx';
import { HintBox } from '../components/HintBox.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import { Modes } from '../components/Studio.tsx';
import { GameSettings } from '../components/GameSettings.tsx';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';
import { useCardNames } from '../components/useCardNames.ts';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { analyzeLink } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';
import { useGameExit } from '../useGameExit.tsx';
import { useUnsavedWork } from '../newVersion.ts';
import { BOT_DIFFICULTIES } from '../local/botDifficulty.ts';
import type { BotDifficulty } from '../local/botDifficulty.ts';

import {
  canUndoTwoPlayerMove,
  expireTwoPlayerTurn,
  isBotTurn,
  placeTwoPlayerMove,
  resignTwoPlayerGame,
  startTwoPlayerGame,
  twoPlayerClock,
  twoPlayerTurn,
  undoTwoPlayerMove,
} from '../local/twoPlayerGame.ts';
import type { TwoPlayerGame } from '../local/twoPlayerGame.ts';
import { useBotMove } from '../local/useBotMove.ts';
import { useGameClock } from '../local/useGameClock.ts';
import { Clock } from '../components/Clock.tsx';

/** Who plays black: player 1, player 2, or a coin toss. */
type First = 'p1' | 'p2' | 'random';
/** Choices made before the game. */
interface Settings {
  first: First;
  difficulty: BotDifficulty;
  /** thinking time per player in minutes; 0 = no clock */
  minutes: number;
  /** tap twice to place a stone */
  confirm: boolean;
  /** show the engine's suggestion for the side to move */
  hint: boolean;
  /** the advisor's thinking time in ms */
  hintMs: number;
}

/** The play page: a local two-player game, or the lobbies for online play. */
export default function Play() {
  const fitBoard = useBoardFit();
  const { t, lang } = useLang();
  const cards = useCardNames(lang);
  const [params] = useSearchParams();
  const online = ONLINE_ENABLED && params.has('online');
  const bot = !online && params.has('bot');
  const [settings, setSettings] = useState<Settings>({
    first: 'random',
    difficulty: 'medium',
    minutes: 5,
    confirm: true,
    hint: false,
    hintMs: 1000,
  });
  const [game, setGame] = useState<TwoPlayerGame | null>(null);
  const [pending, setPending] = useState<number | null>(null);

  const moves = game?.moves;
  const board = useMemo(() => boardFromMoves(moves ?? []), [moves]);
  const turn = game ? twoPlayerTurn(game) : 1;
  const running = !!game && !game.result;
  const { requestExit, exitDialog } = useGameExit(running && game.moves.length > 0);
  useUnsavedWork(!!game?.moves.length); // a finished game too: its board and replay are still on the page

  const tick = useCallback((time: number) => {
    setGame((g) => (g ? expireTwoPlayerTurn(g, time) : g));
  }, []);
  const now = useGameClock(running && !!game.clock, tick);
  const clock = game ? twoPlayerClock(game, now) : null;

  const botTurn = !!game && isBotTurn(game);
  // optional advice is for the human on their turn in bot games
  const { hint, hintMs, difficulty } = settings;
  const advice = useAdvice(board, turn, running && hint && !botTurn, hintMs);
  const difficultyNames: Record<BotDifficulty, string> = {
    veryEasy: t('play.veryEasy'),
    easy: t('play.easy'),
    medium: t('play.medium'),
    hard: t('play.hard'),
    veryHard: t('play.veryHard'),
  };

  function start() {
    const blackIs: 0 | 1 = settings.first === 'p1' ? 0 : settings.first === 'p2' ? 1 : Math.random() < 0.5 ? 0 : 1;
    setGame(startTwoPlayerGame(game?.bot ?? bot, blackIs, settings.minutes, performance.now()));
    setPending(null);
    // the settings page may have been scrolled down to this button: the game starts at the top
    window.scrollTo({ top: 0 });
  }

  const place = useCallback((cell: number, expectedMoves: TwoPlayerGame['moves']) => {
    setPending(null);
    const now = performance.now();
    setGame((g) => (g ? placeTwoPlayerMove(g, cell, expectedMoves, now) : g));
  }, []);

  const botMove = useBotMove(board, turn, moves, running && botTurn, difficulty, place);

  // stable references, so the board is not redrawn on every clock tick
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const onTap = useCallback((cell: number) => tapRef.current(cell), []);
  const pendingStone = useMemo(
    () => (pending !== null && running ? { cell: pending, color: turn } : null),
    [pending, running, turn],
  );

  function tap(cell: number) {
    if (!running || botTurn) return;
    if (!settings.confirm || pending === cell) place(cell, game.moves);
    else setPending(cell);
  }

  function undo() {
    setPending(null);
    const now = performance.now();
    setGame((g) => (g ? undoTwoPlayerMove(g, now) : g));
  }

  function resign() {
    setPending(null);
    const now = performance.now();
    setGame((g) => (g ? resignTwoPlayerGame(g, now) : g));
  }

  // ---------- setup screen ----------
  if (!game) {
    const firstOptions: [First, string][] = [
      ['p1', bot ? t('play.youFirst') : t('play.player1First')],
      ['p2', bot ? t('play.botFirst') : t('play.player2First')],
      ['random', t('common.random')],
    ];
    return (
      <main className="page play-setup">
        <h1>{t('common.startNewGame')}</h1>
        <Modes mode={online ? 'online' : bot ? 'bot' : 'local'} />
        {online ? (
          <OnlineLobby />
        ) : (
          <section className="card setup-card">
            <h2>{bot ? t('play.playAgainstBot') : t('play.passAndPlay')}</h2>
            <p className="muted">{bot ? t('play.playAgainstMoveAdviceEngine') : t('play.takeTurnsOnThisDevice')}</p>
            {bot && (
              <div className="field">
                <span className="field-label" id="bot-difficulty">
                  {t('play.difficulty')}
                </span>
                <SlidingChoices role="group" aria-labelledby="bot-difficulty">
                  {BOT_DIFFICULTIES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={difficulty === level}
                      onClick={() => setSettings((s) => ({ ...s, difficulty: level }))}
                    >
                      {difficultyNames[level]}
                    </button>
                  ))}
                </SlidingChoices>
              </div>
            )}
            <GameSettings minutes={settings.minutes}>
              <div className="field">
                <span className="field-label" id="first-player">
                  {t('common.whoMovesFirstPlaysBlack')}
                </span>
                <SlidingChoices role="group" aria-labelledby="first-player">
                  {firstOptions.map(([v, label]) => (
                    <button
                      key={v}
                      aria-pressed={settings.first === v}
                      onClick={() => setSettings((s) => ({ ...s, first: v }))}
                    >
                      {label}
                    </button>
                  ))}
                </SlidingChoices>
              </div>
              <div className="field">
                <span className="field-label" id="game-time">
                  {t('common.totalThinkingTimePerPlayer')}
                </span>
                <SlidingChoices role="group" aria-labelledby="game-time">
                  {[0, 3, 5, 10].map((m) => (
                    <button
                      key={m}
                      aria-pressed={settings.minutes === m}
                      onClick={() => setSettings((s) => ({ ...s, minutes: m }))}
                    >
                      {m === 0 ? t('common.noClock') : t('common.min', { minutes: m })}
                    </button>
                  ))}
                </SlidingChoices>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={settings.hint}
                  onChange={(e) => setSettings((s) => ({ ...s, hint: e.target.checked }))}
                />
                <span>{t('common.showNextMoveAdviceCan')}</span>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={settings.confirm}
                  onChange={(e) => setSettings((s) => ({ ...s, confirm: e.target.checked }))}
                />
                <span>{t('common.tapTwiceToConfirmMove')}</span>
              </label>
            </GameSettings>
            <button className="btn primary big" onClick={start}>
              {t('common.startGame')}
            </button>
          </section>
        )}
      </main>
    );
  }

  // ---------- game screen ----------
  const names = game.bot ? [t('common.you'), t('play.bot')] : [t('play.player1'), t('play.player2')];
  const nameOf = (color: Player) => names[color === 1 ? game.blackIs : 1 - game.blackIs];
  const colorName = (color: Player) => (color === 1 ? t('common.black') : t('common.white'));
  const res = game.result;

  let status: string;
  if (!res) {
    status =
      pending !== null
        ? t('common.tapAgainToConfirm', { point: cellLabel(pending) })
        : botTurn
          ? botMove.failed
            ? t('play.botCouldNotFindMove')
            : t('play.botIsThinking')
          : game.bot
            ? t('common.yourMove', { color: colorName(turn) })
            : t('common.playerToMove', { player: nameOf(turn), color: colorName(turn) });
  } else if (res.winner === 0) {
    status = t('common.drawBoardIsFull');
  } else {
    const why = {
      five: t('common.fiveInRow'),
      time: t('play.opponentRanOutOfTime'),
      resign: t('play.opponentResigned'),
      draw: '',
    }[res.reason];
    status = t('play.winnerAndReason', {
      player: nameOf(res.winner),
      color: colorName(res.winner),
      you: game.bot && res.winner === (game.blackIs === 0 ? 1 : 2) ? 'yes' : 'no',
      reason: why,
    });
  }

  const playerCard = (color: Player) => (
    <div className={`player ${!res && turn === color ? 'active' : ''} ${res && res.winner === color ? 'winner' : ''}`}>
      <span className={`chip-stone ${color === 1 ? 'black' : 'white'}`} />
      <div className="player-info">
        <b>{nameOf(color)}</b>
        <span className="muted small">
          {colorName(color)}
          {game.bot && (color === 1 ? game.blackIs : 1 - game.blackIs) === 1
            ? t('common.separator') + difficultyNames[difficulty]
            : color === 1
              ? t('common.movesFirst')
              : ''}
        </span>
      </div>
      {clock && <Clock ms={clock[color - 1]} />}
    </div>
  );

  return (
    <main className="page play-page" ref={fitBoard}>
      <div className="play-layout">
        <div className="play-board">
          <Board
            board={board}
            onPlay={running && !botTurn ? onTap : undefined}
            lastMove={game.moves[game.moves.length - 1] ?? null}
            winLine={res?.line}
            heat={advice.heat}
            pending={pendingStone}
            hoverColor={running && !botTurn ? turn : null}
            label={t('common.fiveInRowBoard')}
          />
        </div>
        <aside className="play-side">
          <div className="players" ref={cards}>
            {playerCard(1)}
            {playerCard(2)}
          </div>
          <div className={`status ${res ? 'over' : ''}`} role="status" aria-live="polite">
            {status}
          </div>
          <HintBox
            on={hint}
            onToggle={(on) => setSettings((s) => ({ ...s, hint: on }))}
            timeMs={hintMs}
            onTime={(ms) => setSettings((s) => ({ ...s, hintMs: ms }))}
            advice={advice}
            active={running && hint && !botTurn}
            note={game.bot ? t('play.numbersRankSuggestedMovesFor') : t('play.numbersOnBoardRankTop')}
          />
          <div className="play-actions">
            {botMove.failed && (
              <button className="btn" onClick={botMove.retry}>
                {t('play.retryBotMove')}
              </button>
            )}
            <button className="btn" onClick={undo} disabled={!canUndoTwoPlayerMove(game)}>
              {t('common.undo')}
            </button>
            <button className="btn" onClick={resign} disabled={!!res}>
              {t('common.resign')}
            </button>
            <button className="btn primary" onClick={() => requestExit(start)}>
              {t('common.newGame')}
            </button>
            <button
              className="btn"
              onClick={() =>
                requestExit(() => {
                  setGame(null);
                  setPending(null);
                })
              }
            >
              {t('common.settings')}
            </button>
          </div>
          <div className="room-footer">
            <span className="muted small">{t('common.moveMovesPlayed', { moves: game.moves.length })}</span>
            {game.moves.length > 0 && (
              <Link className="btn sm" to={analyzeLink(board, turn)}>
                {t('play.analyzeThisPosition')}
              </Link>
            )}
          </div>
        </aside>
      </div>
      {exitDialog}
    </main>
  );
}
