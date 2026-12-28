// A 3–8 player game across devices. The server (server/src/multigame.ts) is the
// judge; this page joins a seat, polls once a second and sends moves. Like the
// two-player room, the next-move helper runs on this device only.
import { useEffect, useMemo, useState } from 'react';
import { MIN_PLAYERS, boardFromSeats } from '@gomoku/shared/multi';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import { cellLabel } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import type { Ghost } from '../components/Board.tsx';
import { Check } from '../components/Check.tsx';
import ConfirmActions from '../components/ConfirmActions.tsx';
import { GameLayout, PlayerCard, SeatCards, StatusLine } from '../components/GameLayout.tsx';
import { HintBox } from '../components/HintBox.tsx';
import { useCardNames } from '../components/useCardNames.ts';
import { useColorName } from '../components/useColorName.ts';
import { everyPlayer } from '../data/stones.ts';
import { useLang } from '../i18n/index.tsx';
import { sendMultiLeave, sendMultiMove, sendMultiReady, sendMultiStart } from '../online/multiApi.ts';
import { ReadyMark, ReadyPanel } from '../online/ReadyPanel.tsx';
import { MoveConfirmation, PresentName, RoomFallback, RoomHeader, RoomNotices } from '../online/RoomControls.tsx';
import { MULTI_ROOM } from '../online/roomKinds.ts';
import { onlineSeatClock } from '../online/roomSnapshot.ts';
import { RoomEntry, RoomFooter } from '../online/SeatControls.tsx';
import { useRoom } from '../online/useRoom.ts';
import { useRoomMoves } from '../online/useRoomMoves.ts';

/** A 3–8 player online room, for a player or a spectator. */
export default function MultiRoom() {
  return <RoomEntry room={JoinedRoom} />;
}

function JoinedRoom({ code }: { code: string }) {
  const { t, lang } = useLang();
  const { room, now, connection } = useRoom(MULTI_ROOM, code);
  const [numbers, setNumbers] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
  useEffect(() => setIsLeaving(false), [room?.status, room?.game]);

  const moves = room?.moves;
  const by = room?.by;
  const board = useMemo(() => boardFromSeats(moves ?? [], by ?? []), [moves, by]);
  const players = room?.players ?? MIN_PLAYERS;
  const cards = useCardNames(
    `${lang} ${players} ${room?.you} ${room?.joined} ${room?.status} ${room?.first} ${room?.out}`,
  );
  const you = room?.you ?? null;
  const playing = room?.status === 'playing';
  const isOut = you !== null && !!room?.out.includes(you);
  const hasTurn = playing && you !== null && room.turn === you && !isOut;
  const myTurn = hasTurn && onlineSeatClock(room, you, now) !== 0;
  const { pending, onPlay, confirmation, hints } = useRoomMoves({
    room,
    board,
    busy: connection.busy,
    canAdvise: playing && (you === null || myTurn),
    play: myTurn ? (cell, advice) => connection.send((seat) => sendMultiMove(seat, cell, advice)) : undefined,
  });

  const { problem, busy, saved, send } = connection;
  if (!room || problem === 'disabled' || problem === 'notfound')
    return <RoomFallback code={code} back="/multi" connection={connection} />;

  const { status, ready, turn, first } = room;
  const setReady = (wish: boolean) =>
    send((seat) => sendMultiReady(seat, wish, status === 'finished' ? room.game + 1 : room.game));
  const joined = room.joined.filter(Boolean).length;
  const allSeatedReady = joined >= MIN_PLAYERS && joined < players && ready.length === joined;
  const canStartEarly = allSeatedReady && you !== null && (you === room.host || room.hostAway);
  const readiness = { busy, ready, joined, you, players, onChange: (wish: boolean) => void setReady(wish) };

  return (
    <GameLayout
      board={
        <>
          <ReadyPanel
            {...readiness}
            isOpen={status === 'waiting'}
            isWaitingForHost={allSeatedReady && !canStartEarly}
            onStartEarly={canStartEarly ? () => void send(sendMultiStart) : undefined}
          />
          <Board
            board={board}
            onPlay={onPlay}
            lastMove={room.moves.at(-1) ?? null}
            winLine={room.winLine}
            heat={hints.advice.heat}
            pending={pending}
            hoverColor={myTurn ? turn : null}
            stoneNumbers={numbers}
            label={t('multiplayer.fiveInRowBoardPlayers', { players })}
          />
        </>
      }
    >
      <RoomHeader code={code} path="/multi/" saved={saved} isWatching={you === null} spectators={room.spectators} />
      <SeatCards players={players} isTimed={!!room.clock} isRoom measure={cards}>
        {everyPlayer(players).map((seat) => (
          <RoomSeat key={seat} room={room} seat={seat} clock={onlineSeatClock(room, seat, now)} />
        ))}
      </SeatCards>
      <MultiRoomStatus room={room} myTurn={myTurn} isTimeUp={hasTurn && !myTurn} pending={pending} />
      {status === 'finished' && (
        // in the place of the button of the game, which stays on screen
        <div className="play-actions">
          <ReadyPanel {...readiness} isOpen nextFirst={(first % players) + 1} />
        </div>
      )}
      {isLeaving && playing && you !== null && (
        <div className="callout ask danger">
          <span>{t('multiplayer.withdrawFromThisGameYou')}</span>
          <ConfirmActions
            confirmLabel={t('multiplayer.yesWithdraw')}
            onCancel={() => setIsLeaving(false)}
            onConfirm={() => {
              setIsLeaving(false);
              void send(sendMultiLeave);
            }}
            disabled={busy}
          />
        </div>
      )}
      <RoomNotices connection={connection} />
      {status !== 'finished' && !isOut && <HintBox {...hints} note={t('multiplayer.numbersOnBoardRankTop5Moves')} />}
      {you !== null && playing && !isOut && (
        <div className="play-actions">
          <button className="btn wide" disabled={isLeaving} onClick={() => setIsLeaving(true)}>
            {t('multiplayer.withdrawFromGame')}
          </button>
        </div>
      )}
      <Check className="small" checked={numbers} onChange={setNumbers}>
        {t('multiplayer.playerNumbersOnStones')}
      </Check>
      <MoveConfirmation {...confirmation} />
      <RoomFooter
        key={status}
        connection={connection}
        isSeated={you !== null}
        back="/multi"
        cancelReady={you !== null && ready.includes(you) ? () => setReady(false) : undefined}
      >
        {t('multiplayer.moveMovesPlayedPlayers', { moves: room.moves.length, players })}
        {room.skipped > 0 && t('multiplayer.turnTurnsSkippedForPlayers', { turns: room.skipped })}
      </RoomFooter>
      <p className="muted small">
        {t(room.clock ? 'multiplayer.yourClockRunsOnYour' : 'multiplayer.noClocksAndNoTake')}
      </p>
    </GameLayout>
  );
}

/** One of the seats. */
function RoomSeat({ room, seat, clock }: { room: MultiRoomView; seat: number; clock: number | null }) {
  const { t } = useLang();
  const colorName = useColorName();
  const { you, status } = room;
  const isJoined = room.joined[seat];
  const isOut = room.out.includes(seat);
  const playing = status === 'playing';
  const name = (
    <span className="seat-name">{seat === you ? t('common.you') : t('multiplayer.player', { player: seat })}</span>
  );
  const note = () => {
    if (!isJoined) return t('multiplayer.notHereYet');
    if (isOut) return room.clock?.[seat] === 0 ? t('common.outOfTime') : t('multiplayer.withdrew');
    return colorName(seat);
  };
  return (
    <PlayerCard
      isSeat
      player={seat}
      name={isJoined ? <PresentName online={room.online[seat]}>{name}</PresentName> : name}
      note={
        <>
          {note()}
          {room.first === seat && playing && !isOut && t('multiplayer.first')}
        </>
      }
      isActive={playing && room.turn === seat}
      isWinner={status === 'finished' && room.winner === seat}
      states={[seat === you && 'me', !isJoined && 'empty', isOut && 'out']}
      mark={!playing && isJoined && <ReadyMark ready={room.ready.includes(seat)} />}
      clock={clock}
    />
  );
}

interface StatusProps {
  room: MultiRoomView;
  myTurn: boolean;
  /** it was this player's turn, and the server has not said yet who is next */
  isTimeUp: boolean;
  pending: Ghost | null;
}

/** What the player can do now, or how the game ended. */
function MultiRoomStatus({ room, myTurn, isTimeUp, pending }: StatusProps) {
  const { t } = useLang();
  const colorName = useColorName();
  const { status, you, turn, out, winner, reason, players } = room;
  const inFull = (seat: number) => t('multiplayer.playerAndColor', { player: seat, color: colorName(seat) });

  function result(winner: number): string {
    const why = {
      last: t('multiplayer.lastPlayerRemaining'),
      time: t('multiplayer.lastOpponentRanOutOf'),
      five: t('common.fiveInRow'),
      draw: '',
    }[reason ?? 'five'];
    if (winner === you) return t('common.youWin', { reason: why });
    return t('multiplayer.winnerAndReason', { player: inFull(winner), reason: why });
  }

  function text(): string {
    if (status === 'waiting') {
      const joined = room.joined.filter(Boolean).length;
      return joined < players ? t('multiplayer.playersJoined', { joined, players }) : '';
    }
    if (status === 'finished') return winner ? result(winner) : t('common.drawBoardIsFull');
    if (pending) return t('common.tapAgainToConfirm', { point: cellLabel(pending.cell) });
    if (myTurn) return t('common.yourMove', { color: colorName(turn) });
    if (isTimeUp) return t('multiplayer.timeIsUpWaitingFor');
    const player = inFull(turn);
    if (you === null || out.includes(you)) return t('multiplayer.toMove', { player });
    return t('multiplayer.waitingFor', { player });
  }

  const line = text();
  return line && <StatusLine isOver={status === 'finished'}>{line}</StatusLine>;
}
