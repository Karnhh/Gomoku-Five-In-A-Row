// A two-player online room (/room/:code). The server (server/src/game.ts) is the
// judge; this page joins a seat (or watches), polls once a second and sends actions.
// The next-move advice runs on this device only.
import { useMemo, useState } from 'react';
import type { RoomView } from '@gomoku/shared/room';
import { PLAYERS, boardFromMoves, cellLabel, emptyBoard, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { lastOf } from '@gomoku/shared/lists';
import Board from '../components/Board.tsx';
import type { Ghost } from '../components/Board.tsx';
import { GameLayout, PlayerCard, StatusLine } from '../components/GameLayout.tsx';
import { HintBox } from '../components/HintBox.tsx';
import { useCardNames } from '../components/useCardNames.ts';
import { useColorName } from '../components/useColorName.ts';
import { useLang } from '../i18n/index.tsx';
import { sendMove, sendReady } from '../online/api.ts';
import { ReadyMark, ReadyPanel } from '../online/ReadyPanel.tsx';
import { MoveConfirmation, PresentName, RoomHeader, RoomNotices } from '../online/RoomControls.tsx';
import { RoomEntry } from '../online/RoomEntry.tsx';
import type { RoomProps } from '../online/RoomEntry.tsx';
import { RoomFooter } from '../online/RoomFooter.tsx';
import { TWO_PLAYER_ROOM } from '../online/roomKinds.ts';
import { currentPause, onlineTwoPlayerClock } from '../online/roomSnapshot.ts';
import { GameActions, PauseOverlay, PauseRequest, RematchOffer, UndoRequest } from '../online/TwoPlayerPanels.tsx';
import type { RoomConnection } from '../online/useRoom.ts';
import { useRoomMoves } from '../online/useRoomMoves.ts';

/** shown instead of the position during a time-out, so nobody can study it */
const HIDDEN = { board: emptyBoard(), lastMove: null, heat: undefined };
/** the length of a time-out that the form suggests first */
const DEFAULT_PAUSE_S = 30;

/** A two-player online room, for a player or a spectator. */
export default function Room() {
  return <RoomEntry kind={TWO_PLAYER_ROOM} room={TwoPlayerRoom} />;
}

/** Withdraws the confirmation for this game or the wish for the next one, if the player has given one. */
function withdrawalOf({ you, status, rematchBy, ready, game }: RoomView, { send }: RoomConnection<RoomView>) {
  if (you === null) return undefined;
  const wantsRematch = status === 'finished' && rematchBy === you;
  if (!wantsRematch && !ready.includes(you)) return undefined;
  return () => send((seat) => sendReady(seat, false, wantsRematch ? game + 1 : game));
}

/** The room with its board, its two players and everything they can do. */
function TwoPlayerRoom({ code, room, now, connection }: RoomProps<RoomView>) {
  const { t, lang } = useLang();
  const { you, status, moves } = room;
  const cards = useCardNames(`${lang} ${you} ${room.joined} ${status}`);
  const board = useMemo(() => boardFromMoves(moves), [moves]);
  const isSeated = you !== null;
  const isTimed = room.minutes > 0;
  const playing = status === 'playing';
  const pause = currentPause(room, now);
  const isPaused = pause?.state === 'on';
  const myTurn = playing && you === room.turn && !isPaused;
  const { pending, onPlay, confirmation, hints } = useRoomMoves({
    room,
    board,
    busy: connection.busy,
    canAdvise: playing && room.pause?.state !== 'on' && (!isSeated || you === room.turn),
    play: myTurn ? (cell, advice) => connection.send((seat) => sendMove(seat, cell, advice)) : undefined,
  });
  const clock = onlineTwoPlayerClock(room, now);
  const withdraw = withdrawalOf(room, connection);

  return (
    <GameLayout
      board={
        <>
          <Readiness room={room} connection={connection} />
          <Board
            {...(isPaused ? HIDDEN : { board, lastMove: lastOf(moves), heat: hints.advice.heat })}
            onPlay={onPlay}
            winLine={room.winLine}
            pending={pending}
            hoverColor={myTurn ? room.turn : null}
            label={t('common.fiveInRowBoard')}
          />
        </>
      }
      over={isPaused && <PauseOverlay pause={pause} you={you} />}
    >
      <RoomHeader {...{ code, room, connection }} path="/room/" />
      <div className="players" ref={cards}>
        {PLAYERS.map((color, i) => (
          <RoomPlayer key={color} room={room} color={color} clock={isTimed ? clock[i] : null} />
        ))}
      </div>
      <RoomStatus room={room} myTurn={myTurn} pending={pending} />
      <Requests {...{ room, pause, connection }} onCancelRematch={() => void withdraw?.()} />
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
        cancelReady={withdraw}
        isTimed={playing && isTimed}
      >
        {t('common.moveMovesPlayed', { moves: moves.length })}
      </RoomFooter>
    </GameLayout>
  );
}

/** What the parts of the page need. */
type Shown = Pick<RoomProps<RoomView>, 'room' | 'connection'>;

/** Who is ready for the first game. */
function Readiness({ room, connection: { busy, send } }: Shown) {
  return (
    <ReadyPanel
      busy={busy}
      isOpen={room.status === 'waiting'}
      joined={room.joined.filter(Boolean).length}
      ready={room.ready}
      you={room.you}
      players={PLAYERS.length}
      isTimed={room.minutes > 0}
      onChange={(ready) => void send((seat) => sendReady(seat, ready, room.game))}
    />
  );
}

interface RequestsProps extends Shown {
  pause: ReturnType<typeof currentPause>;
  onCancelRematch: () => void;
}

/** What the players ask of each other: to take a move back, for a time-out, to give up or for another game. */
function Requests({ room, pause, connection, onCancelRematch }: RequestsProps) {
  const [pauseSeconds, setPauseSeconds] = useState(DEFAULT_PAUSE_S);
  const { you, status, undoBy, rematchBy } = room;
  const playing = status === 'playing';
  return (
    <>
      {playing && undoBy !== null && <UndoRequest by={undoBy} you={you} connection={connection} />}
      {pause?.state === 'asked' && <PauseRequest pause={pause} you={you} connection={connection} />}
      {playing && you !== null && (
        <GameActions
          key={room.game}
          room={room}
          you={you}
          hasPause={pause !== null}
          pauseSeconds={pauseSeconds}
          onPauseSeconds={setPauseSeconds}
          connection={connection}
        />
      )}
      {status === 'finished' && you !== null && (
        <RematchOffer by={rematchBy} you={you} connection={connection} onCancel={onCancelRematch} />
      )}
    </>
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
  function resultFor(color: Player): string {
    const loser = other(color);
    const friendOrYou = loser === you ? t('online.you') : t('online.yourFriend');
    const player = you === null ? colorName(loser) : friendOrYou;
    const why = {
      five: t('common.fiveInRow'),
      time: t('online.ranOutOfTime', { player }),
      resign: t('online.resigned', { player }),
      draw: '',
    }[reason ?? 'five'];
    if (you === null) return t('online.wins', { color: colorName(color), reason: why });
    return color === you ? t('common.youWin', { reason: why }) : t('online.youLose', { reason: why });
  }

  function text(): string {
    if (status === 'waiting') return joined.includes(false) ? t('online.shareCodeOrLinkWith') : '';
    if (status === 'finished') return winner ? resultFor(winner) : t('common.drawBoardIsFull');
    if (pending) return t('common.tapAgainToConfirm', { point: cellLabel(pending.cell) });
    if (you === null) return t('common.colorToMove', { color: colorName(turn) });
    return myTurn ? t('common.yourMove', { color: colorName(turn) }) : t('online.waitingForYourFriendsMove');
  }

  const line = text();
  return line && <StatusLine isOver={status === 'finished'}>{line}</StatusLine>;
}
