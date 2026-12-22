// A 3–8 player game across devices. The server (server/src/multigame.ts) is the
// judge; this page joins a seat, polls once a second and sends moves. Like the
// two-player room, the next-move helper runs on this device only.
import type { CSSProperties } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { cellLabel } from '@gomoku/shared/rules';
import { MIN_PLAYERS, boardFromSeats } from '@gomoku/shared/multi';
import type { AdviceInfo } from '@gomoku/shared/room';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import { Clock } from '../components/Clock.tsx';
import Board from '../components/Board.tsx';
import { HintBox } from '../components/HintBox.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import { ReadyMark, ReadyPanel } from '../online/ReadyPanel.tsx';
import { useRoomConnection } from '../online/useRoomConnection.ts';
import { RoomEntry, RoomFooter, RoomsDisabled } from '../online/SeatControls.tsx';
import { getRoom } from '../online/api.ts';
import {
  getMulti,
  joinMulti,
  sendMultiLeave,
  sendMultiMove,
  sendMultiReady,
  sendMultiStart,
} from '../online/multiApi.ts';
import { stoneClass, stoneName } from '../data/stones.ts';
import ConfirmActions from '../components/ConfirmActions.tsx';
import { useLang } from '../i18n/index.tsx';
import { PlaySkeleton } from '../components/Skeleton.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';
import { useCardNames } from '../components/useCardNames.ts';

import { acceptMultiplayerRoom } from '../online/roomSnapshot.ts';
import type { RoomSnapshot } from '../online/roomSnapshot.ts';

/** A 3–8 player online room, for a player or a spectator. */
export default function MultiRoom() {
  const code = (useParams().code ?? '').toUpperCase();
  return (
    <RoomEntry key={code} code={code}>
      <JoinedRoom code={code} />
    </RoomEntry>
  );
}

function JoinedRoom({ code }: { code: string }) {
  const fitBoard = useBoardFit();
  const { t, lang } = useLang();
  const [room, setRoom] = useState<RoomSnapshot<MultiRoomView> | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [hint, setHint] = useState(false);
  const [hintMs, setHintMs] = useState(1000);
  const timeChanges = useRef(0);
  const stopPresses = useRef(0);

  const [now, setNow] = useState(0);

  const accept = useCallback((v: MultiRoomView) => {
    const receivedAt = performance.now();
    setRoom((prev) => acceptMultiplayerRoom(prev, v, receivedAt));
    setNow(receivedAt);
  }, []);

  const { token, saved, problem, retry, act, busy, notice } = useRoomConnection(
    code,
    joinMulti,
    getMulti,
    getRoom,
    '/room/',
    accept,
  );

  const moves = room?.moves;
  const by = room?.by;
  const board = useMemo(() => boardFromSeats(moves ?? [], by ?? []), [moves, by]);
  const n = room?.players ?? 3;
  const cards = useCardNames(`${lang} ${n} ${room?.you} ${room?.joined}`);
  const you = room?.you ?? null;
  const playing = room?.status === 'playing';
  const ticking = playing && !!room.clock;
  useEffect(() => {
    if (!ticking) return;
    const interval = setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(interval);
  }, [ticking]);
  const clock = room?.clock;
  const remaining = (seat: number) => {
    const elapsed = playing && room.turn === seat ? Math.max(0, now - room.receivedAt) : 0;
    return Math.max(0, (clock?.[seat] ?? 0) - elapsed);
  };
  const iLeft = you !== null && !!room?.out.includes(you);
  const myTurn = playing && you !== null && room?.turn === you && !iLeft && (!clock || remaining(you) > 0);
  const adviceTurn = room && room.turn > 0 ? room.turn : 1;
  const adviceActive = hint && playing && (you === null || myTurn);
  const advice = useAdvice(board, adviceTurn, adviceActive, hintMs, n, room?.out);

  const moveCount = room?.moves.length ?? 0;
  useEffect(() => setPending(null), [moveCount, room?.game, room?.turn]);
  useEffect(() => setLeaveAsk(false), [room?.status, room?.game]);

  const tapRef = useRef<(cell: number) => void>(() => {});
  const onTap = useCallback((cell: number) => tapRef.current(cell), []);
  const turn = room?.turn;
  const pendingAt = useMemo(
    () => (pending !== null && turn !== undefined ? { cell: pending, color: turn } : null),
    [pending, turn],
  );

  if (problem === 'disabled') return <RoomsDisabled retry={retry} />;
  if (problem === 'notfound') {
    return (
      <main className="page">
        <h1>{t('common.roomNotFound')}</h1>
        <p className="muted intro">{t('common.thereIsNoRoomCode', { code })}</p>
        <Link to="/multi" className="btn primary">
          {t('common.backToCreateRoom')}
        </Link>
      </main>
    );
  }
  if (!room) {
    // the room's layout in gray until the server answers, so the board and panel appear in place
    return (
      <PlaySkeleton
        message={problem === 'network' ? t('common.couldNotReachServerRetrying') : t('common.enteringRoom')}
      />
    );
  }

  const colorName = (p: number) => t(stoneName(p));
  const seatName = (p: number) => (p === you ? t('common.you') : t('multiplayer.player', { player: p }));
  const seatFull = (p: number) => t('multiplayer.playerAndColor', { player: p, color: colorName(p) });
  const readyGame = room.status === 'finished' ? room.game + 1 : room.game;
  const setReady = (ready: boolean) => act(() => sendMultiReady(code, token, ready, readyGame));
  const taken = room.joined.filter(Boolean).length;
  const allSeatedReady = taken >= MIN_PLAYERS && taken < n && room.ready.length === taken;
  const canStartEarly = allSeatedReady && you !== null && (you === room.host || room.hostAway);
  const seats = Array.from({ length: n }, (_, i) => i + 1);

  const tap = (cell: number) => {
    if (!myTurn || !token) return;
    if (confirm && pending !== cell) {
      setPending(cell);
      return;
    }
    setPending(null);
    const res = hint ? advice.result : null;
    const idx = res ? res.moves.findIndex((m) => m.cell === cell) : -1;
    const info: AdviceInfo = {
      on: hint,
      timeMs: hint ? hintMs : null,
      rank: idx >= 0 ? idx + 1 : null,
      shown: res ? res.moves.length : hint ? 0 : null,
      depth: res ? res.depth : null,
      best: res && res.best >= 0 ? res.best : null,
      score: res && res.moves.length ? res.score : null,
      changes: hint ? timeChanges.current : null,
      stops: hint ? stopPresses.current : null,
      done: hint ? advice.complete : null,
    };
    timeChanges.current = 0;
    stopPresses.current = 0;
    void act(() => sendMultiMove(code, token, cell, info));
  };
  tapRef.current = tap;

  const link = `${location.origin}/multi/${code}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setShowLink(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setShowLink(true);
    }
  };

  let status: string;
  if (room.status === 'waiting') {
    status = taken < n ? t('multiplayer.playersJoined', { joined: taken, players: n }) : '';
  } else if (playing) {
    if (pending !== null && myTurn) status = t('common.tapAgainToConfirm', { point: cellLabel(pending) });
    else if (myTurn) status = t('common.yourMove', { color: colorName(room.turn) });
    else if (clock && room.turn === you && remaining(you) === 0) status = t('multiplayer.timeIsUpWaitingFor');
    else if (you === null || iLeft) status = t('multiplayer.toMove', { player: seatFull(room.turn) });
    else status = t('multiplayer.waitingFor', { player: seatFull(room.turn) });
  } else if (room.winner === 0) {
    status = t('common.drawBoardIsFull');
  } else {
    const w = room.winner as number;
    const why =
      room.reason === 'last'
        ? t('multiplayer.lastPlayerRemaining')
        : room.reason === 'time'
          ? t('multiplayer.lastOpponentRanOutOf')
          : t('common.fiveInRow');
    status =
      w === you
        ? t('common.youWin', { reason: why })
        : t('multiplayer.winnerAndReason', { player: seatFull(w), reason: why });
  }

  return (
    <main className="page play-page" ref={fitBoard}>
      <div className="play-layout">
        <div className="play-board">
          <ReadyPanel
            busy={busy}
            open={room.status === 'waiting'}
            joined={taken}
            waitingForHost={allSeatedReady && !canStartEarly}
            ready={room.ready}
            you={you}
            players={n}
            onChange={setReady}
            onStartEarly={canStartEarly ? () => act(() => sendMultiStart(code, token)) : undefined}
          />
          <Board
            board={board}
            onPlay={myTurn ? onTap : undefined}
            lastMove={room.moves[room.moves.length - 1] ?? null}
            winLine={room.winLine}
            heat={advice.heat}
            pending={myTurn ? pendingAt : null}
            hoverColor={myTurn ? room.turn : null}
            stoneNumbers={numbers}
            label={t('multiplayer.fiveInRowBoardPlayers', { players: n })}
          />
        </div>
        <aside className="play-side">
          <div className="room-head">
            <span className="muted small">{t('common.roomCode')}</span>
            <b className="room-code mono">{code}</b>
            <button className="btn sm" onClick={copy}>
              {copied ? t('common.copied') : t('common.copyLink')}
            </button>
            {you === null && <span className="pill">{t('common.watching')}</span>}
          </div>
          {showLink && <div className="mono small link-text">{link}</div>}
          {!saved && you !== null && (
            <p className="notice small" role="status">
              {t('common.yourBrowserCouldNotSave')}
            </p>
          )}
          {room.spectators > 0 && (
            <p className="spectators small">
              <i className="eye" aria-hidden="true" />
              {t('multiplayer.watching', { spectators: room.spectators })}
            </p>
          )}

          <div
            ref={cards}
            className={`players multi room n${n}${clock ? ' timed' : ''}`}
            style={{ '--half': Math.ceil(n / 2) } as CSSProperties}
            role="list"
          >
            {seats.map((p) => {
              const out = room.out.includes(p);
              const expired = out && clock?.[p] === 0;
              return (
                <div
                  key={p}
                  role="listitem"
                  className={`player ${p === you ? 'me' : ''} ${room.joined[p] ? '' : 'empty'} ${playing && room.turn === p ? 'active' : ''} ${room.status === 'finished' && room.winner === p ? 'winner' : ''} ${out ? 'out' : ''}`}
                >
                  <span className={`chip-stone ${stoneClass(p)}`} data-seat={p} />
                  {!playing && room.joined[p] && <ReadyMark ready={room.ready.includes(p)} />}
                  <div className="player-info">
                    <b>
                      <span className="seat-name">{seatName(p)}</span>{' '}
                      {room.joined[p] && (
                        <i
                          className={`dot ${room.online[p] ? 'on' : ''}`}
                          title={room.online[p] ? t('common.online') : t('common.offline')}
                        />
                      )}
                    </b>
                    <span className="muted small">
                      {!room.joined[p]
                        ? t('multiplayer.notHereYet')
                        : out
                          ? expired
                            ? t('common.outOfTime')
                            : t('multiplayer.withdrew')
                          : colorName(p)}
                      {room.first === p && playing && !out ? t('multiplayer.first') : ''}
                    </span>
                  </div>
                  {clock && <Clock ms={remaining(p)} />}
                </div>
              );
            })}
          </div>
          {status && (
            <div className={`status ${room.status === 'finished' ? 'over' : ''}`} role="status">
              {status}
            </div>
          )}

          <ReadyPanel
            busy={busy}
            open={room.status === 'finished'}
            ready={room.ready}
            joined={taken}
            you={you}
            players={n}
            nextFirst={(room.first % n) + 1}
            onChange={setReady}
          />
          {leaveAsk && playing && you !== null && token && (
            <div className="callout ask danger">
              <span>{t('multiplayer.withdrawFromThisGameYou')}</span>
              <ConfirmActions
                confirmLabel={t('multiplayer.yesWithdraw')}
                onCancel={() => setLeaveAsk(false)}
                onConfirm={() => {
                  setLeaveAsk(false);
                  void act(() => sendMultiLeave(code, token));
                }}
                disabled={busy}
              />
            </div>
          )}
          {notice && (
            <p className="notice small" role="alert">
              {notice}
            </p>
          )}
          {problem === 'network' && <p className="notice small">{t('common.connectionProblemRetrying')}</p>}

          {room.status !== 'finished' && !iLeft && (
            <HintBox
              on={hint}
              onToggle={setHint}
              timeMs={hintMs}
              onTime={(ms) => {
                if (ms !== hintMs) timeChanges.current++;
                setHintMs(ms);
              }}
              onStop={() => {
                stopPresses.current++;
              }}
              advice={advice}
              active={adviceActive}
              idleText={
                room.status === 'waiting' ? t('common.adviceStartsWhenGameDoes') : t('common.adviceAppearsOnYourTurn')
              }
              note={t('multiplayer.numbersOnBoardRankTop5Moves')}
            />
          )}

          {you !== null && token && playing && !iLeft && (
            <div className="play-actions">
              <button className="btn wide" disabled={leaveAsk} onClick={() => setLeaveAsk(true)}>
                {t('multiplayer.withdrawFromGame')}
              </button>
            </div>
          )}
          <label className="check small">
            <input type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} />
            <span>{t('multiplayer.playerNumbersOnStones')}</span>
          </label>
          <label className="check small">
            <input
              type="checkbox"
              checked={confirm}
              onChange={(e) => {
                setConfirm(e.target.checked);
                setPending(null);
              }}
            />
            <span>{t('common.tapTwiceToConfirmMove')}</span>
          </label>
          <RoomFooter
            key={room.status}
            code={code}
            token={you === null ? null : token}
            saved={saved}
            back="/multi"
            busy={busy}
            cancelReady={you !== null && room.ready.includes(you) ? () => setReady(false) : undefined}
          >
            {t('multiplayer.moveMovesPlayedPlayers', { moves: room.moves.length, players: n })}
            {room.skipped > 0 && t('multiplayer.turnTurnsSkippedForPlayers', { turns: room.skipped })}
          </RoomFooter>
          <p className="muted small">{t('multiplayer.noClocksAndNoTake')}</p>
        </aside>
      </div>
    </main>
  );
}
