// A two-player game on this device, or against the bot.
import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PLAYERS, boardFromMoves, cellLabel } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { lastOf } from '@gomoku/shared/lists';
import Board from '../components/Board.tsx';
import type { Ghost } from '../components/Board.tsx';
import { GameLayout, PlayerCard, StatusLine } from '../components/GameLayout.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import { useCardNames } from '../components/useCardNames.ts';
import { useColorName } from '../components/useColorName.ts';
import { usePlacing } from '../components/usePlacing.ts';
import { analyzeLink } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';
import type { BotDifficulty } from './botDifficulty.ts';
import { ExitButtons, LocalHints } from './LocalControls.tsx';
import {
  canUndoTwoPlayerMove,
  holderOf,
  isBotTurn,
  placeTwoPlayerMove,
  resignTwoPlayerGame,
  twoPlayerTurn,
  undoTwoPlayerMove,
} from './twoPlayerGame.ts';
import type { TwoPlayerGame } from './twoPlayerGame.ts';
import { useBotMove } from './useBotMove.ts';
import { useDifficultyNames } from './useDifficultyNames.ts';
import type { LocalGameState } from './useLocalGame.ts';
import type { MoveSettings } from './useSettings.ts';

/** What the page calls the player with a color. */
function usePlayerName(game: TwoPlayerGame): (color: Player) => string {
  const { t } = useLang();
  const names = game.bot ? [t('common.you'), t('play.bot')] : [t('play.player1'), t('play.player2')];
  return (color) => names[holderOf(game, color)];
}

interface Props {
  local: LocalGameState<TwoPlayerGame>;
  game: TwoPlayerGame;
  settings: MoveSettings & { difficulty: BotDifficulty };
  change: (some: Partial<MoveSettings>) => void;
  /** start again with the same settings */
  onStart: () => void;
}

/** The position, whose turn it is, the moves of the bot and the advice for the player. */
function useTwoPlayerMoves({ local: { isRunning, play }, game, settings }: Pick<Props, 'local' | 'game' | 'settings'>) {
  const { moves } = game;
  const { hint, hintMs, confirm, difficulty } = settings;
  const board = useMemo(() => boardFromMoves(moves), [moves]);
  const turn = twoPlayerTurn(game);
  const botTurn = isRunning && isBotTurn(game);
  const isPlayable = isRunning && !botTurn;
  // optional advice is for the human on their turn in bot games
  const isAdvising = isPlayable && hint;
  const advice = useAdvice({ board, turn }, { active: isAdvising, timeMs: hintMs });

  const place = useCallback(
    (cell: number, expected: TwoPlayerGame['moves']) =>
      play((current, now) => placeTwoPlayerMove(current, { cell, expectedMoves: expected }, now)),
    [play],
  );
  const botMove = useBotMove({ board, turn, moves }, { active: botTurn, difficulty, place });
  const placing = usePlacing({ moves, turn, confirm, place: isPlayable ? (cell) => place(cell, moves) : null });
  return { ...placing, board, turn, botTurn, botMove, isPlayable, isAdvising, advice };
}

/** The board with everything around it. */
export function TwoPlayerScreen({ local, game, settings, change, onStart }: Props) {
  const { t, lang } = useLang();
  const cards = useCardNames(lang);
  const { clock, play, exitDialog } = local;
  const { moves, result, bot } = game;
  const { board, turn, botTurn, botMove, isPlayable, isAdvising, advice, ...placing } = useTwoPlayerMoves({
    local,
    game,
    settings,
  });

  function restart() {
    onStart();
    placing.unmark();
  }

  return (
    <GameLayout
      board={
        <Board
          board={board}
          onPlay={placing.onPlay}
          lastMove={lastOf(moves)}
          winLine={result?.line}
          heat={advice.heat}
          pending={placing.pending}
          hoverColor={isPlayable ? turn : null}
          label={t('common.fiveInRowBoard')}
        />
      }
      over={exitDialog}
    >
      <div className="players" ref={cards}>
        {PLAYERS.map((color, i) => (
          <LocalPlayer
            key={color}
            game={game}
            color={color}
            difficulty={settings.difficulty}
            clock={clock && clock[i]}
          />
        ))}
      </div>
      <TwoPlayerStatus game={game} pending={placing.pending} botTurn={botTurn} botFailed={botMove.failed} />
      <LocalHints
        {...{ settings, change, advice }}
        active={isAdvising}
        note={bot ? t('play.numbersRankSuggestedMovesFor') : t('play.numbersOnBoardRankTop')}
      />
      <div className="play-actions">
        {botMove.failed && (
          <button className="btn" onClick={botMove.retry}>
            {t('play.retryBotMove')}
          </button>
        )}
        <button className="btn" onClick={() => play(undoTwoPlayerMove)} disabled={!canUndoTwoPlayerMove(game)}>
          {t('common.undo')}
        </button>
        <button className="btn" onClick={() => play(resignTwoPlayerGame)} disabled={!!result}>
          {t('common.resign')}
        </button>
        <ExitButtons local={local} onStart={restart} />
      </div>
      <div className="room-footer">
        <span className="muted small">{t('common.moveMovesPlayed', { moves: moves.length })}</span>
        {moves.length > 0 && (
          <Link className="btn sm" to={analyzeLink(board, turn)}>
            {t('play.analyzeThisPosition')}
          </Link>
        )}
      </div>
    </GameLayout>
  );
}

interface PlayerProps {
  game: TwoPlayerGame;
  color: Player;
  difficulty: BotDifficulty;
  clock: number | null;
}

/** The card of one player. */
function LocalPlayer({ game, color, difficulty, clock }: PlayerProps) {
  const { t } = useLang();
  const nameOf = usePlayerName(game);
  const colorName = useColorName();
  const difficultyNames = useDifficultyNames();
  const isBot = game.bot && holderOf(game, color) === 1;
  const more = () => {
    if (isBot) return t('common.separator') + difficultyNames[difficulty];
    return color === PLAYERS[0] ? t('common.movesFirst') : '';
  };
  return (
    <PlayerCard
      player={color}
      name={nameOf(color)}
      note={colorName(color) + more()}
      isActive={!game.result && twoPlayerTurn(game) === color}
      isWinner={game.result?.winner === color}
      clock={clock}
    />
  );
}

interface StatusProps {
  game: TwoPlayerGame;
  pending: Ghost | null;
  botTurn: boolean;
  botFailed: boolean;
}

/** Whose turn it is, or how the game ended. */
function TwoPlayerStatus({ game, pending, botTurn, botFailed }: StatusProps) {
  const { t } = useLang();
  const nameOf = usePlayerName(game);
  const colorName = useColorName();
  const { result, bot } = game;

  function toMove(): string {
    if (pending) return t('common.tapAgainToConfirm', { point: cellLabel(pending.cell) });
    if (botTurn) return botFailed ? t('play.botCouldNotFindMove') : t('play.botIsThinking');
    const turn = twoPlayerTurn(game);
    if (bot) return t('common.yourMove', { color: colorName(turn) });
    return t('common.playerToMove', { player: nameOf(turn), color: colorName(turn) });
  }

  function ending({ winner, reason }: NonNullable<TwoPlayerGame['result']>): string {
    if (winner === 0) return t('common.drawBoardIsFull');
    const why = {
      five: t('common.fiveInRow'),
      time: t('play.opponentRanOutOfTime'),
      resign: t('play.opponentResigned'),
      draw: '',
    }[reason];
    return t('play.winnerAndReason', {
      player: nameOf(winner),
      color: colorName(winner),
      you: bot && holderOf(game, winner) === 0 ? 'yes' : 'no',
      reason: why,
    });
  }

  return <StatusLine isOver={!!result}>{result ? ending(result) : toMove()}</StatusLine>;
}
