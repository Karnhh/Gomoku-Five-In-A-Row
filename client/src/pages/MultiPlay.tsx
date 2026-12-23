// The 3–8 player page (/multi): the same 15×15 board, one color per player,
// turns in order 1, 2, …, n, and the first five in a row wins. Played on one
// device here, or across devices through an online room (MultiRoom.tsx). The
// next-move helper is the paranoid α–β search (ai/game-playing/multi.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { cellLabel } from '@gomoku/shared/rules';
import { MAX_PLAYERS, MIN_PLAYERS, boardFromSeats } from '@gomoku/shared/multi';
import Board from '../components/Board.tsx';
import { HintBox } from '../components/HintBox.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import { MultiClockOptions } from '../components/MultiClockOptions.tsx';
import { Clock } from '../components/Clock.tsx';
import { Modes } from '../components/Studio.tsx';
import { GameSettings } from '../components/GameSettings.tsx';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';
import { useCardNames } from '../components/useCardNames.ts';
import { stoneClass, stoneName } from '../data/stones.ts';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { useLang } from '../i18n/index.tsx';
import { useGameExit } from '../useGameExit.tsx';
import { useUnsavedWork } from '../newVersion.ts';

import MultiLobby from '../online/MultiLobby.tsx';
import {
  canUndoMultiplayerMove,
  expireMultiplayerTurn,
  multiplayerClock,
  placeMultiplayerMove,
  startMultiplayerGame,
  undoMultiplayerMove,
} from '../local/multiplayerGame.ts';
import type { MultiplayerGame } from '../local/multiplayerGame.ts';
import { useGameClock } from '../local/useGameClock.ts';

/** Choices made before the game. */
interface Settings {
  players: number;
  minutes: number;
  /** tap twice to place a stone */
  confirm: boolean;
  /** show the helper's suggestion for the player to move */
  hint: boolean;
  /** the helper's thinking time in ms */
  hintMs: number;
  /** player numbers on the stones */
  numbers: boolean;
}

/** The player counts offered: 3 to 8. */
const COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

/** The 3–8 player page: choose the number of players, then play on one device or create an online room. */
export default function MultiPlay() {
  const fitBoard = useBoardFit();
  const { t, num, lang } = useLang();
  const [params] = useSearchParams();
  const [settings, setSettings] = useState<Settings>({
    players: 4,
    minutes: 0,
    confirm: true,
    hint: false,
    hintMs: 1000,
    numbers: true,
  });
  const [game, setGame] = useState<MultiplayerGame | null>(null);
  const [pending, setPending] = useState<number | null>(null);

  const n = game?.players ?? settings.players;
  const cards = useCardNames(`${lang} ${n} ${game?.out}`);
  const board = useMemo(() => boardFromSeats(game?.moves ?? [], game?.by ?? []), [game?.moves, game?.by]);
  const turn = game?.turn ?? 1;
  const running = !!game && !game.result;
  const { requestExit, exitDialog } = useGameExit(running && game.moves.length > 0);
  useUnsavedWork(!!game?.moves.length); // a finished game too: its board and replay are still on the page
  const { hint, hintMs } = settings;
  const advice = useAdvice(board, turn, running && hint, hintMs, n, game?.out);
  const tick = useCallback((time: number) => {
    setGame((g) => (g ? expireMultiplayerTurn(g, time) : g));
  }, []);
  const now = useGameClock(running && !!game.clock, tick);
  const clock = game ? multiplayerClock(game, now) : null;
  useEffect(() => setPending(null), [turn, running]);

  const colorName = (p: number) => t(stoneName(p));
  const playerName = (p: number) => t('multiplayer.player', { player: p });

  function start() {
    setGame(startMultiplayerGame(settings.players, settings.minutes, performance.now()));
    setPending(null);
    window.scrollTo({ top: 0 });
  }

  function place(cell: number) {
    setPending(null);
    const time = performance.now();
    setGame((g) => (g ? placeMultiplayerMove(g, cell, turn, time) : g));
  }

  function tap(cell: number) {
    if (!running) return;
    if (!settings.confirm || pending === cell) place(cell);
    else setPending(cell);
  }
  // a stable handler, so the board is drawn again only when what it shows changes
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const onTap = useCallback((cell: number) => tapRef.current(cell), []);
  const pendingStone = useMemo(
    () => (pending !== null && running ? { cell: pending, color: turn } : null),
    [pending, running, turn],
  );

  function undo() {
    setPending(null);
    const time = performance.now();
    setGame((g) => (g ? undoMultiplayerMove(g, time) : g));
  }

  const setNumbers = (on: boolean) => setSettings((s) => ({ ...s, numbers: on }));

  // ---------- setup screen ----------
  if (!game) {
    const lobby = ONLINE_ENABLED && <MultiLobby players={settings.players} minutes={settings.minutes} />;
    // from "Create a room for 3–8 players": on a phone the first card is the one on screen
    const onlineFirst = params.has('online');
    return (
      <main className="page play-setup multi-setup">
        <h1>{t('common.startNewGame')}</h1>
        <Modes mode="multi" />
        <section className="card setup-card multi-count">
          <div className="field">
            <span className="field-label" id="player-count">
              {t('multiplayer.numberOfPlayers')}
            </span>
            <SlidingChoices className="player-count-options" role="group" aria-labelledby="player-count">
              {COUNTS.map((k) => (
                <button
                  key={k}
                  aria-pressed={settings.players === k}
                  onClick={() => setSettings((s) => ({ ...s, players: k }))}
                >
                  {num(k)}
                </button>
              ))}
            </SlidingChoices>
          </div>
          <MultiClockOptions
            minutes={settings.minutes}
            onChange={(minutes) => setSettings((s) => ({ ...s, minutes }))}
          />
          <ol className="multi-roster" aria-label={t('multiplayer.eachPlayersColor')}>
            {Array.from({ length: settings.players }, (_, i) => i + 1).map((p) => (
              <li key={p}>
                <span className={`chip-stone sm ${stoneClass(p)}`} /> {playerName(p)}
                {t('common.separator')}
                {colorName(p)}
              </li>
            ))}
          </ol>
        </section>
        <div className="setup-grid">
          {onlineFirst && lobby}
          <section className="card setup-card">
            <h2>{t('multiplayer.oneDevice')}</h2>
            <p className="muted">{t('multiplayer.takeTurnsOnThisDevice')}</p>
            <button className="btn primary big" onClick={start}>
              {t('multiplayer.startPlayerGame', { players: settings.players })}
            </button>
            {/* the extras sit under the main button, level with the room-code row beside it */}
            <div className="card-extra">
              <GameSettings>
                <label className="check">
                  <input type="checkbox" checked={settings.numbers} onChange={(e) => setNumbers(e.target.checked)} />
                  <span>{t('multiplayer.showPlayerNumbersOnStones')}</span>
                </label>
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

  // ---------- game screen ----------
  const res = game.result;

  let status: string;
  if (!res) {
    status =
      pending !== null
        ? t('common.tapAgainToConfirm', { point: cellLabel(pending) })
        : t('common.playerToMove', { player: playerName(turn), color: colorName(turn) });
  } else if (res.winner === 0) {
    status = t('common.drawBoardIsFull');
  } else {
    const why = res.reason === 'time' ? t('multiplayer.everyoneElseRanOutOf') : t('common.fiveInRow');
    status = t('multiplayer.winnerColorAndReason', {
      player: playerName(res.winner),
      color: colorName(res.winner),
      reason: why,
    });
  }

  return (
    <main className="page play-page" ref={fitBoard}>
      <div className="play-layout">
        <div className="play-board">
          <Board
            board={board}
            onPlay={running ? onTap : undefined}
            lastMove={game.moves[game.moves.length - 1] ?? null}
            winLine={res?.line}
            heat={advice.heat}
            pending={pendingStone}
            hoverColor={running ? turn : null}
            stoneNumbers={settings.numbers}
            label={t('multiplayer.fiveInRowBoardPlayers', { players: n })}
          />
        </div>
        <aside className="play-side">
          <div
            ref={cards}
            className={`players multi n${n}${clock ? ' timed' : ''}`}
            style={{ '--half': Math.ceil(n / 2) } as CSSProperties}
            role="list"
          >
            {Array.from({ length: n }, (_, i) => i + 1).map((p) => (
              <div
                key={p}
                role="listitem"
                className={`player ${!res && turn === p ? 'active' : ''} ${res && res.winner === p ? 'winner' : ''} ${game.out.includes(p) ? 'out' : ''}`}
              >
                <span className={`chip-stone ${stoneClass(p)}`} data-seat={p} />
                <div className="player-info">
                  <b>{playerName(p)}</b>
                  <span className="muted small">{game.out.includes(p) ? t('common.outOfTime') : colorName(p)}</span>
                </div>
                {clock && <Clock ms={clock[p]} />}
              </div>
            ))}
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
            active={running && hint}
            note={t('multiplayer.numbersOnBoardRankTop')}
          />
          <label className="check">
            <input type="checkbox" checked={settings.numbers} onChange={(e) => setNumbers(e.target.checked)} />
            <span>{t('multiplayer.playerNumbersOnStones')}</span>
          </label>
          <div className="play-actions">
            <button className="btn" onClick={undo} disabled={!canUndoMultiplayerMove(game)}>
              {t('common.undo')}
            </button>
            <button className="btn primary" onClick={() => requestExit(start)}>
              {t('common.newGame')}
            </button>
            <button
              className="btn wide"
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
          <p className="muted small">
            {t('multiplayer.moveMovesPlayedPlayers', { moves: game.moves.length, players: n })}
          </p>
        </aside>
      </div>
      {exitDialog}
    </main>
  );
}
