// A game of three to eight players on this device.
import { useMemo } from 'react';
import { boardFromSeats } from '@gomoku/shared/multi';
import { cellLabel } from '@gomoku/shared/rules';
import { lastOf } from '@gomoku/shared/lists';
import Board from '../components/Board.tsx';
import type { Ghost } from '../components/Board.tsx';
import { Check } from '../components/Check.tsx';
import { GameLayout, PlayerCard, SeatCards, StatusLine } from '../components/GameLayout.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import { useCardNames } from '../components/useCardNames.ts';
import { useColorName } from '../components/useColorName.ts';
import { usePlacing } from '../components/usePlacing.ts';
import { everyPlayer } from '../data/stones.ts';
import { useLang } from '../i18n/index.tsx';
import { ExitButtons, LocalHints } from './LocalControls.tsx';
import { canUndoMultiplayerMove, placeMultiplayerMove, undoMultiplayerMove } from './multiplayerGame.ts';
import type { MultiplayerGame } from './multiplayerGame.ts';
import type { LocalGameState } from './useLocalGame.ts';
import type { MoveSettings } from './useSettings.ts';

/** What can be set in such a game. */
export interface MultiplayerSettings extends MoveSettings {
  /** player numbers on the stones */
  numbers: boolean;
}

interface Props {
  local: LocalGameState<MultiplayerGame>;
  game: MultiplayerGame;
  settings: MultiplayerSettings;
  change: (some: Partial<MultiplayerSettings>) => void;
  /** start again with the same settings */
  onStart: () => void;
}

/** The board with everything around it. */
export function MultiplayerScreen({ local, game, settings, change, onStart }: Props) {
  const { t, lang } = useLang();
  const { isRunning, clock, play, exitDialog } = local;
  const { players, moves, by, turn, out, result } = game;
  const { hint, hintMs, confirm, numbers } = settings;
  const cards = useCardNames(`${lang} ${players} ${out}`);
  const board = useMemo(() => boardFromSeats(moves, by), [moves, by]);
  const isAdvising = isRunning && hint;
  const advice = useAdvice({ board, turn, players, out }, { active: isAdvising, timeMs: hintMs });
  const place = (cell: number) =>
    play((current, now) => placeMultiplayerMove(current, { cell, expectedTurn: turn }, now));
  const { onPlay, pending, unmark } = usePlacing({ moves, turn, confirm, place: isRunning ? place : null });

  function restart() {
    onStart();
    unmark();
  }

  return (
    <GameLayout
      board={
        <Board
          board={board}
          onPlay={onPlay}
          lastMove={lastOf(moves)}
          winLine={result?.line}
          heat={advice.heat}
          pending={pending}
          hoverColor={isRunning ? turn : null}
          stoneNumbers={numbers}
          label={t('multiplayer.fiveInRowBoardPlayers', { players })}
        />
      }
      over={exitDialog}
    >
      <SeatCards players={players} isTimed={!!clock} measure={cards}>
        {everyPlayer(players).map((player) => (
          <LocalSeat key={player} game={game} player={player} clock={clock && clock[player]} />
        ))}
      </SeatCards>
      <MultiplayerStatus game={game} pending={pending} />
      <LocalHints {...{ settings, change, advice }} active={isAdvising} note={t('multiplayer.numbersOnBoardRankTop')} />
      <Check checked={numbers} onChange={(on) => change({ numbers: on })}>
        {t('multiplayer.playerNumbersOnStones')}
      </Check>
      <div className="play-actions">
        <button className="btn" onClick={() => play(undoMultiplayerMove)} disabled={!canUndoMultiplayerMove(game)}>
          {t('common.undo')}
        </button>
        <ExitButtons local={local} onStart={restart} isWide />
      </div>
      <p className="muted small">{t('multiplayer.moveMovesPlayedPlayers', { moves: moves.length, players })}</p>
    </GameLayout>
  );
}

/** The card of one player. */
function LocalSeat({ game, player, clock }: { game: MultiplayerGame; player: number; clock: number | null }) {
  const { t } = useLang();
  const colorName = useColorName();
  const isOut = game.out.includes(player);
  return (
    <PlayerCard
      isSeat
      player={player}
      name={t('multiplayer.player', { player })}
      note={isOut ? t('common.outOfTime') : colorName(player)}
      isActive={!game.result && game.turn === player}
      isWinner={game.result?.winner === player}
      states={[isOut && 'out']}
      clock={clock}
    />
  );
}

/** Whose turn it is, or how the game ended. */
function MultiplayerStatus({ game: { result, turn }, pending }: { game: MultiplayerGame; pending: Ghost | null }) {
  const { t } = useLang();
  const colorName = useColorName();
  const inWords = (player: number) => ({ player: t('multiplayer.player', { player }), color: colorName(player) });

  function text(): string {
    if (!result) {
      if (pending) return t('common.tapAgainToConfirm', { point: cellLabel(pending.cell) });
      return t('common.playerToMove', inWords(turn));
    }
    if (result.winner === 0) return t('common.drawBoardIsFull');
    const reason = result.reason === 'time' ? t('multiplayer.everyoneElseRanOutOf') : t('common.fiveInRow');
    return t('multiplayer.winnerColorAndReason', { ...inWords(result.winner), reason });
  }

  return <StatusLine isOver={!!result}>{text()}</StatusLine>;
}
