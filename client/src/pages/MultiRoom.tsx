// A 3–8 player game across devices. The server (server/src/multigame.ts) is the
// judge; this page joins a seat, polls once a second and sends moves. Like the
// two-player room, the next-move helper runs on this device only.
import { useEffect, useMemo, useState } from 'react';
import { MIN_PLAYERS, boardFromSeats } from '@gomoku/shared/multi';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import { cellLabel } from '@gomoku/shared/rules';
import { lastOf } from '@gomoku/shared/lists';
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
import { MoveConfirmation, PresentName, RoomHeader, RoomNotices } from '../online/RoomControls.tsx';
import { RoomEntry } from '../online/RoomEntry.tsx';
import type { RoomProps } from '../online/RoomEntry.tsx';
import { RoomFooter } from '../online/RoomFooter.tsx';
import { MULTI_ROOM } from '../online/roomKinds.ts';
import { onlineSeatClock } from '../online/roomSnapshot.ts';
import type { RoomSnapshot } from '../online/roomSnapshot.ts';
import { useRoomMoves } from '../online/useRoomMoves.ts';

/** A 3–8 player online room, for a player or a spectator. */
export default function MultiRoom() {
  return <RoomEntry kind={MULTI_ROOM} room={LargeRoom} />;
}

/** Whose turn it is for this player: their own time can be up before the server has said who is next. */
function turnOf(room: RoomSnapshot<MultiRoomView>, now: number): 'mine' | 'timeUp' | 'other' {
  const { you, status, turn, out } = room;
  if (you === null || status !== 'playing' || turn !== you || out.includes(you)) return 'other';
  return onlineSeatClock(room, you, now) === 0 ? 'timeUp' : 'mine';
}

/** The room with its board, its players and everything they can do. */
function LargeRoom({ code, room, now, connection }: RoomProps<MultiRoomView>) {
  const { t, lang } = useLang();
  const { you, status, game, players, moves, by, out } = room;
  const [numbers, setNumbers] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
  useEffect(() => setIsLeaving(false), [status, game]);

  const board = useMemo(() => boardFromSeats(moves, by), [moves, by]);
  const cards = useCardNames(`${lang} ${players} ${you} ${room.joined} ${status} ${room.first} ${out}`);
  const isSeated = you !== null;
  const playing = status === 'playing';
  const isOut = isSeated && out.includes(you);
  const turn = turnOf(room, now);
  const { pending, onPlay, confirmation, hints } = useRoomMoves({
    room,
    board,
    busy: connection.busy,
    canAdvise: playing && (!isSeated || turn === 'mine'),
    play: turn === 'mine' ? (cell, advice) => connection.send((seat) => sendMultiMove(seat, cell, advice)) : undefined,
  });

  return (
    <GameLayout
      board={
        <>
          <FirstGame room={room} connection={connection} />
          <Board
            board={board}
            onPlay={onPlay}
            lastMove={lastOf(moves)}
            winLine={room.winLine}
            heat={hints.advice.heat}
            pending={pending}
            hoverColor={turn === 'mine' ? room.turn : null}
            stoneNumbers={numbers}
            label={t('multiplayer.fiveInRowBoardPlayers', { players })}
          />
        </>
      }
    >
      <RoomHeader {...{ code, room, connection }} path="/multi/" />
      <SeatCards players={players} isTimed={Boolean(room.clock)} isRoom measure={cards}>
        {everyPlayer(players).map((seat) => (
          <RoomSeat key={seat} room={room} seat={seat} clock={onlineSeatClock(room, seat, now)} />
        ))}
      </SeatCards>
      <MultiRoomStatus room={room} turn={turn} pending={pending} />
      {status === 'finished' && <NextGame room={room} connection={connection} />}
      {isLeaving && playing && isSeated && <Withdrawal connection={connection} onDone={() => setIsLeaving(false)} />}
      <RoomNotices connection={connection} />
      {status !== 'finished' && !isOut && <HintBox {...hints} note={t('multiplayer.numbersOnBoardRankTop5Moves')} />}
      {isSeated && playing && !isOut && (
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
        isSeated={isSeated}
        back={MULTI_ROOM.lobby}
        cancelReady={isSeated && room.ready.includes(you) ? () => setReady({ room, connection }, false) : undefined}
      >
        {t('multiplayer.moveMovesPlayedPlayers', { moves: moves.length, players })}
        {room.skipped > 0 && t('multiplayer.turnTurnsSkippedForPlayers', { turns: room.skipped })}
      </RoomFooter>
      <p className="muted small">
        {t(room.clock ? 'multiplayer.yourClockRunsOnYour' : 'multiplayer.noClocksAndNoTake')}
      </p>
    </GameLayout>
  );
}

/** What the parts of the page need. */
type Shown = Pick<RoomProps<MultiRoomView>, 'room' | 'connection'>;

/** Confirms this game, or the next one once it has ended. */
const setReady = ({ room, connection }: Shown, wish: boolean): Promise<boolean> =>
  connection.send((seat) => sendMultiReady(seat, wish, room.status === 'finished' ? room.game + 1 : room.game));

/** What the panel shows of the players who have confirmed. */
const readinessOf = (shown: Shown) => ({
  busy: shown.connection.busy,
  ready: shown.room.ready,
  joined: shown.room.joined.filter(Boolean).length,
  you: shown.room.you,
  players: shown.room.players,
  onChange: (wish: boolean) => void setReady(shown, wish),
});

/** Who is ready for the first game. The host can start it before every seat is taken. */
function FirstGame({ room, connection }: Shown) {
  const { you, players } = room;
  const readiness = readinessOf({ room, connection });
  const { joined, ready } = readiness;
  const allSeatedReady = joined >= MIN_PLAYERS && joined < players && ready.length === joined;
  const canStartEarly = allSeatedReady && you !== null && (you === room.host || room.hostAway);
  return (
    <ReadyPanel
      {...readiness}
      isOpen={room.status === 'waiting'}
      isWaitingForHost={allSeatedReady && !canStartEarly}
      onStartEarly={canStartEarly ? () => void connection.send(sendMultiStart) : undefined}
    />
  );
}

/** Who is ready for another game, in the place of the button of the game, which stays on screen. */
function NextGame({ room, connection }: Shown) {
  return (
    <div className="play-actions">
      <ReadyPanel {...readinessOf({ room, connection })} isOpen nextFirst={(room.first % room.players) + 1} />
    </div>
  );
}

/** Asks before the player gives up. */
function Withdrawal({ connection, onDone }: Pick<Shown, 'connection'> & { onDone: () => void }) {
  const { t } = useLang();
  return (
    <div className="callout ask danger">
      <span>{t('multiplayer.withdrawFromThisGameYou')}</span>
      <ConfirmActions
        confirmLabel={t('multiplayer.yesWithdraw')}
        onCancel={onDone}
        onConfirm={() => {
          onDone();
          void connection.send(sendMultiLeave);
        }}
        disabled={connection.busy}
      />
    </div>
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
  turn: ReturnType<typeof turnOf>;
  pending: Ghost | null;
}

/** What the player can do now, or how the game ended. */
function MultiRoomStatus({ room, turn, pending }: StatusProps) {
  const { t } = useLang();
  const colorName = useColorName();
  const { status, you, out, winner, reason, players } = room;
  const inFull = (seat: number) => t('multiplayer.playerAndColor', { player: seat, color: colorName(seat) });

  function resultFor(seat: number): string {
    const why = {
      last: t('multiplayer.lastPlayerRemaining'),
      time: t('multiplayer.lastOpponentRanOutOf'),
      five: t('common.fiveInRow'),
      draw: '',
    }[reason ?? 'five'];
    if (seat === you) return t('common.youWin', { reason: why });
    return t('multiplayer.winnerAndReason', { player: inFull(seat), reason: why });
  }

  function text(): string {
    if (status === 'waiting') {
      const joined = room.joined.filter(Boolean).length;
      return joined < players ? t('multiplayer.playersJoined', { joined, players }) : '';
    }
    if (status === 'finished') return winner ? resultFor(winner) : t('common.drawBoardIsFull');
    if (pending) return t('common.tapAgainToConfirm', { point: cellLabel(pending.cell) });
    if (turn === 'mine') return t('common.yourMove', { color: colorName(room.turn) });
    if (turn === 'timeUp') return t('multiplayer.timeIsUpWaitingFor');
    const player = inFull(room.turn);
    if (you === null || out.includes(you)) return t('multiplayer.toMove', { player });
    return t('multiplayer.waitingFor', { player });
  }

  const line = text();
  return line && <StatusLine isOver={status === 'finished'}>{line}</StatusLine>;
}
