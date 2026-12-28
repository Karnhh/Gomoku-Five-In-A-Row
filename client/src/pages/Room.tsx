// A two-player online room (/room/:code). The server (server/src/game.ts) is the
// judge; this page joins a seat (or watches), polls once a second and sends actions.
// The next-move advice runs on this device only.
import { useMemo, useState } from 'react';
import type { RoomView } from '@gomoku/shared/room';
import { PLAYERS, boardFromMoves, cellLabel, emptyBoard, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import type { Ghost } from '../components/Board.tsx';
import { GameLayout, PlayerCard, StatusLine } from '../components/GameLayout.tsx';
import { HintBox } from '../components/HintBox.tsx';
import { useCardNames } from '../components/useCardNames.ts';
import { useColorName } from '../components/useColorName.ts';
import { useLang } from '../i18n/index.tsx';
import { sendMove, sendReady } from '../online/api.ts';
import { ReadyMark, ReadyPanel } from '../online/ReadyPanel.tsx';
import { MoveConfirmation, PresentName, RoomFallback, RoomHeader, RoomNotices } from '../online/RoomControls.tsx';
import { TWO_PLAYER_ROOM } from '../online/roomKinds.ts';
import { currentPause, onlineTwoPlayerClock } from '../online/roomSnapshot.ts';
import { RoomEntry, RoomFooter } from '../online/SeatControls.tsx';
import { GameActions, PauseOverlay, PauseRequest, RematchOffer, UndoRequest } from '../online/TwoPlayerPanels.tsx';
import { useRoom } from '../online/useRoom.ts';
import { useRoomMoves } from '../online/useRoomMoves.ts';

/** shown instead of the position during a time-out, so nobody can study it */
const HIDDEN_BOARD = emptyBoard();
/** the length of a time-out that the form suggests first */
const DEFAULT_PAUSE_S = 30;

/** A two-player online room, for a player or a spectator. */
export default function Room() {
  return <RoomEntry room={JoinedRoom} />;
}

function JoinedRoom({ code }: { code: string }) {
  const { t, lang } = useLang();
  const { room, now, connection } = useRoom(TWO_PLAYER_ROOM, code);
  const [pauseSeconds, setPauseSeconds] = useState(DEFAULT_PAUSE_S);
  const cards = useCardNames(`${lang} ${room?.you} ${room?.joined} ${room?.status}`);
  const moves = room?.moves;
  const board = useMemo(() => boardFromMoves(moves ?? []), [moves]);
  const playing = room?.status === 'playing';
  const pause = room && currentPause(room, now);
  const isPaused = pause?.state === 'on';
  const myTurn = playing && room.you === room.turn && !isPaused;
  const { pending, onPlay, confirmation, hints } = useRoomMoves({
    room,
    board,
    busy: connection.busy,
    canAdvise: playing && room.pause?.state !== 'on' && (room.you === null || room.you === room.turn),
    play: myTurn ? (cell, advice) => connection.send((seat) => sendMove(seat, cell, advice)) : undefined,
  });

  const { problem, busy, saved, send } = connection;
  if (!room || problem === 'disabled' || problem === 'notfound')
    return <RoomFallback code={code} back="/play" connection={connection} />;

  const { you, status } = room;
  const isSeated = you !== null;
  const hasAskedRematch = status === 'finished' && isSeated && room.rematchBy === you;
  const cancelReady = () => send((seat) => sendReady(seat, false, hasAskedRematch ? room.game + 1 : room.game));
  const canCancel = isSeated && (room.ready.includes(you) || hasAskedRematch);
  const clock = onlineTwoPlayerClock(room, now);

  return (
    <GameLayout
      board={
        <>
          <ReadyPanel
            busy={busy}
            isOpen={status === 'waiting'}
            joined={room.joined.filter(Boolean).length}
            ready={room.ready}
            you={you}
            players={PLAYERS.length}
            isTimed={room.minutes > 0}
            onChange={(ready) => void send((seat) => sendReady(seat, ready, room.game))}
          />
          <Board
            board={isPaused ? HIDDEN_BOARD : board}
            onPlay={onPlay}
            lastMove={isPaused ? null : (room.moves.at(-1) ?? null)}
            winLine={room.winLine}
            heat={isPaused ? undefined : hints.advice.heat}
            pending={pending}
            hoverColor={myTurn ? room.turn : null}
            label={t('common.fiveInRowBoard')}
          />
        </>
      }
      over={isPaused && <PauseOverlay pause={pause} you={you} />}
    >
      <RoomHeader code={code} path="/room/" saved={saved} isWatching={!isSeated} spectators={room.spectators} />
      <div className="players" ref={cards}>
        {PLAYERS.map((color, i) => (
          <RoomPlayer key={color} room={room} color={color} clock={room.minutes > 0 ? clock[i] : null} />
        ))}
      </div>
      <RoomStatus room={room} myTurn={myTurn} pending={pending} />
      {playing && room.undoBy !== null && <UndoRequest by={room.undoBy} you={you} connection={connection} />}
      {pause?.state === 'asked' && <PauseRequest pause={pause} you={you} connection={connection} />}
      {playing && isSeated && (
        <GameActions
          key={room.game}
          room={room}
          you={you}
          hasPause={!!pause}
          pauseSeconds={pauseSeconds}
          onPauseSeconds={setPauseSeconds}
          connection={connection}
        />
      )}
      {status === 'finished' && isSeated && (
        <RematchOffer by={room.rematchBy} you={you} connection={connection} onCancel={() => void cancelReady()} />
      )}
      <RoomNotices connection={connection} />
      {status !== 'finished' && (
        <HintBox
          {...hints}
          note={isSeated ? t('online.numbersOnBoardRankTop5Moves') : t('online.numbersOnBoardRankTop')}
        />
      )}
      <MoveConfirmation {...confirmation} />
      <RoomFooter
        key={status}
        connection={connection}
        isSeated={isSeated}
        back="/play?online=1"
        cancelReady={canCancel ? cancelReady : undefined}
        isTimed={playing && room.minutes > 0}
      >
        {t('common.moveMovesPlayed', { moves: room.moves.length })}
      </RoomFooter>
    </GameLayout>
  );
}

/** One of the two seats. */
function RoomPlayer({ room, color, clock }: { room: RoomView; color: Player; clock: number | null }) {
  const { t } = useLang();
  const colorName = useColorName();
  const { you, status } = room;
  const [isJoined, online] = [room.joined[color - 1], room.online[color - 1]];
  const who = () => {
    if (you === null) return colorName(color);
    return color === you ? t('common.you') : t('online.friend');
  };
  return (
    <PlayerCard
      player={color}
      name={isJoined ? <PresentName online={online}>{who()}</PresentName> : t('online.openSeat')}
      note={
        <>
          {colorName(color)}
          {color === PLAYERS[0] && t('common.movesFirst')}
        </>
      }
      isActive={status === 'playing' && room.turn === color}
      isWinner={status === 'finished' && room.winner === color}
      mark={status === 'waiting' && isJoined && <ReadyMark ready={room.ready.includes(color)} />}
      clock={clock}
    />
  );
}

/** What the player can do now, or how the game ended. */
function RoomStatus({ room, myTurn, pending }: { room: RoomView; myTurn: boolean; pending: Ghost | null }) {
  const { t } = useLang();
  const colorName = useColorName();
  const { status, you, turn, winner, reason, joined } = room;

  /** Says plainly who won and why, from this viewer's side of the board. */
  function result(winner: Player): string {
    const loser = other(winner);
    const friendOrYou = loser === you ? t('online.you') : t('online.yourFriend');
    const player = you === null ? colorName(loser) : friendOrYou;
    const why = {
      five: t('common.fiveInRow'),
      time: t('online.ranOutOfTime', { player }),
      resign: t('online.resigned', { player }),
      draw: '',
    }[reason ?? 'five'];
    if (you === null) return t('online.wins', { color: colorName(winner), reason: why });
    return winner === you ? t('common.youWin', { reason: why }) : t('online.youLose', { reason: why });
  }

  function text(): string {
    if (status === 'waiting') return joined.includes(false) ? t('online.shareCodeOrLinkWith') : '';
    if (status === 'finished') return winner ? result(winner) : t('common.drawBoardIsFull');
    if (pending) return t('common.tapAgainToConfirm', { point: cellLabel(pending.cell) });
    if (you === null) return t('common.colorToMove', { color: colorName(turn) });
    return myTurn ? t('common.yourMove', { color: colorName(turn) }) : t('online.waitingForYourFriendsMove');
  }

  const line = text();
  return line && <StatusLine isOver={status === 'finished'}>{line}</StatusLine>;
}
