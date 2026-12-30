// What the pages of both kinds of game on this device do alike.
import { useCallback, useState } from 'react';
import { useGameExit } from '../useGameExit.tsx';
import { useUnsavedWork } from '../newVersion.ts';
import { useGameClock } from './useGameClock.ts';

/** What the games for two and for more have in common. */
export interface LocalGame {
  readonly moves: readonly number[];
  readonly clock: readonly number[] | null;
  readonly result: unknown;
}

/** What the rules of a game say about its clock. */
export interface ClockRules<Game> {
  /** The game with the result or the turn that the clock brings about, or the same game. */
  expire: (game: Game, now: number) => Game;
  /** What is left of everybody's time. */
  clock: (game: Game, now: number) => readonly number[] | null;
}

/** A game on this device: its state, its clock, and the question before it is lost. */
export function useLocalGame<Game extends LocalGame>({ expire, clock }: ClockRules<Game>) {
  const [game, setGame] = useState<Game | null>(null);
  const isRunning = !!game && !game.result;
  const { requestExit, exitDialog } = useGameExit(isRunning && game.moves.length > 0);
  useUnsavedWork(!!game?.moves.length); // a finished game too: its board and replay are still on the page
  const tick = useCallback((now: number) => setGame((current) => current && expire(current, now)), [expire]);
  const now = useGameClock(isRunning && !!game.clock, tick);

  /** Changes the game as it is by then: a clock may tick in between. */
  const play = useCallback((change: (game: Game, now: number) => Game) => {
    const at = performance.now();
    setGame((current) => current && change(current, at));
  }, []);

  /** Starts a game, in place of the one there is. */
  function start(newGame: (now: number) => Game) {
    setGame(newGame(performance.now()));
    // the settings page may have been scrolled down to the button: the game starts at the top
    window.scrollTo({ top: 0 });
  }

  const close = () => setGame(null);

  return { game, isRunning, clock: game && clock(game, now), play, start, close, requestExit, exitDialog };
}

/** A game on this device, and what the players can do. */
export type LocalGameState<Game extends LocalGame> = ReturnType<typeof useLocalGame<Game>>;
