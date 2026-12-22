// A two-player online room (/room/:code). The server (server/src/game.ts) is the
// judge; this page joins a seat (or watches), polls once a second and sends actions.
// The next-move advice runs on this device only.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { boardFromMoves, cellLabel, emptyBoard, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import type { AdviceInfo, RoomView } from '@gomoku/shared/room';
import { Clock } from '../components/Clock.tsx';
import Board from '../components/Board.tsx';
import { HintBox } from '../components/HintBox.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import { getRoom, joinRoom, sendMove, sendPause, sendReady, sendRematch, sendResign, sendUndo } from '../online/api.ts';
import Modal from '../components/Modal.tsx';
import { ReadyMark, ReadyPanel } from '../online/ReadyPanel.tsx';
import { useRoomConnection } from '../online/useRoomConnection.ts';
import { RoomEntry, RoomFooter, RoomsDisabled } from '../online/SeatControls.tsx';
import { getMulti } from '../online/multiApi.ts';
import ConfirmActions from '../components/ConfirmActions.tsx';
import { useLang } from '../i18n/index.tsx';
import { PlaySkeleton } from '../components/Skeleton.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';
import { useCardNames } from '../components/useCardNames.ts';

import { acceptTwoPlayerRoom, onlineTwoPlayerClock } from '../online/roomSnapshot.ts';
import type { RoomSnapshot } from '../online/roomSnapshot.ts';

/** shown instead of the position during a time-out, so nobody can study it */
const HIDDEN_BOARD = emptyBoard();

/** A two-player online room, for a player or a spectator. */
export default function Room() {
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
  const [room, setRoom] = useState<RoomSnapshot<RoomView> | null>(null);
  const cards = useCardNames(`${lang} ${room?.you} ${room?.joined} ${room?.status}`);
  const [pending, setPending] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [resignAsk, setResignAsk] = useState(false);
  const [pauseAsk, setPauseAsk] = useState(false);
  const [pauseSeconds, setPauseSeconds] = useState(30);
  const [hint, setHint] = useState(false);
  const [hintMs, setHintMs] = useState(1000);
  /** counted from one of my moves to the next, then sent with the move */
  const timeChanges = useRef(0);
  const stopPresses = useRef(0);
  const [, setTick] = useState(0);
  const accept = useCallback((v: RoomView) => {
    const receivedAt = performance.now();
    setRoom((prev) => acceptTwoPlayerRoom(prev, v, receivedAt));
  }, []);

  const { token, saved, problem, retry, act, busy, notice } = useRoomConnection(
    code,
    joinRoom,
    getRoom,
    getMulti,
    '/multi/',
    accept,
  );

  // repaint the running clock a few times a second
  // (a time-out counts down too, even in a game without clocks)
  const ticking = room?.status === 'playing' && (room.minutes > 0 || !!room.pause);
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [ticking]);

  const moves = room?.moves;
  const board = useMemo(() => boardFromMoves(moves ?? []), [moves]);
  // Advice is private to this device: a player gets it on their own turn only,
  // a spectator for whoever is to move. The engine runs here, not on the server.
  const adviceTurn: Player = room?.turn ?? 1;
  const adviceActive =
    hint && room?.status === 'playing' && room.pause?.state !== 'on' && (room.you === null || room.you === room.turn);
  const advice = useAdvice(board, adviceTurn, adviceActive, hintMs);

  // a pending tap belongs to one position only
  const moveCount = room?.moves.length ?? 0;
  useEffect(() => setPending(null), [moveCount, room?.game]);
  useEffect(() => {
    setResignAsk(false);
    setPauseAsk(false);
  }, [room?.status, room?.game]);

  // stable references, so the board is not redrawn on every clock tick
  // (hooks, so they come before the early returns below)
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
        <Link to="/play" className="btn primary">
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

  const you = room.you;
  const playing = room.status === 'playing';
  const rematchPending = room.status === 'finished' && you !== null && room.rematchBy === you;
  const cancelReady = () => act(() => sendReady(code, token, false, rematchPending ? room.game + 1 : room.game));
  // time-out: count down locally between polls
  const pause = room.pause;
  const now = performance.now();
  const pauseLeft = pause ? pause.msLeft - (now - room.receivedAt) : 0;
  const pauseOn = playing && pause?.state === 'on' && pauseLeft > 0;
  const pauseAsked = playing && pause?.state === 'asked' && pauseLeft > 0;
  const pauseSecs = Math.max(1, Math.ceil(pauseLeft / 1000));
  const myTurn = playing && you === room.turn && !pauseOn;
  const colorName = (c: Player) => (c === 1 ? t('common.black') : t('common.white'));
  const who = (c: Player) => (you === null ? colorName(c) : c === you ? t('common.you') : t('online.friend'));

  const clock = onlineTwoPlayerClock(room, now);

  const tap = (cell: number) => {
    if (!myTurn || !token) return;
    if (confirm && pending !== cell) {
      setPending(cell);
      return;
    }
    setPending(null);
    // logged with the move: was advice on, for how long, and which rank did the player pick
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
    void act(() => sendMove(code, token, cell, info));
  };
  tapRef.current = tap;
  const pendingStone = myTurn ? pendingAt : null;
  const lastMover: Player | null = room.moves.length ? other(room.turn) : null;
  const canAskUndo = playing && you !== null && lastMover === you && room.undoBy === null;

  const link = `${location.origin}/room/${code}`;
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
    status = room.joined.includes(false) ? t('online.shareCodeOrLinkWith') : '';
  } else if (playing) {
    if (pending !== null && myTurn) status = t('common.tapAgainToConfirm', { point: cellLabel(pending) });
    else if (you === null) status = t('common.colorToMove', { color: colorName(room.turn) });
    else
      status = myTurn ? t('common.yourMove', { color: colorName(room.turn) }) : t('online.waitingForYourFriendsMove');
  } else if (room.winner === 0) {
    status = t('common.drawBoardIsFull');
  } else {
    const w = room.winner as Player;
    const loser = other(w);
    // say plainly who won and why, from this viewer's side of the board
    const whoLost = you === null ? colorName(loser) : loser === you ? t('online.you') : t('online.yourFriend');
    const why = {
      five: t('common.fiveInRow'),
      time: t('online.ranOutOfTime', { player: whoLost }),
      resign: t('online.resigned', { player: whoLost }),
      draw: '',
    }[room.reason ?? 'five'];
    status =
      you === null
        ? t('online.wins', { color: colorName(w), reason: why })
        : w === you
          ? t('common.youWin', { reason: why })
          : t('online.youLose', { reason: why });
  }

  const playerCard = (c: Player) => (
    <div
      className={`player ${playing && room.turn === c ? 'active' : ''} ${room.status === 'finished' && room.winner === c ? 'winner' : ''}`}
    >
      <span className={`chip-stone ${c === 1 ? 'black' : 'white'}`} />
      <div className="player-info">
        <b>
          {room.joined[c - 1] ? who(c) : t('online.openSeat')}{' '}
          {room.joined[c - 1] && (
            <i
              className={`dot ${room.online[c - 1] ? 'on' : ''}`}
              title={room.online[c - 1] ? t('common.online') : t('common.offline')}
            />
          )}
        </b>
        <span className="muted small">
          {colorName(c)}
          {c === 1 ? t('common.movesFirst') : ''}
        </span>
      </div>
      {room.status === 'waiting' && room.joined[c - 1] && <ReadyMark ready={room.ready.includes(c)} />}
      {room.minutes > 0 && <Clock ms={clock[c - 1]} />}
    </div>
  );

  return (
    <main className="page play-page" ref={fitBoard}>
      <div className="play-layout">
        <div className="play-board">
          <ReadyPanel
            busy={busy}
            open={room.status === 'waiting'}
            joined={room.joined.filter(Boolean).length}
            ready={room.ready}
            you={you}
            players={2}
            timed={room.minutes > 0}
            onChange={(ready) => act(() => sendReady(code, token, ready, room.game))}
          />
          <Board
            board={pauseOn ? HIDDEN_BOARD : board}
            onPlay={myTurn ? onTap : undefined}
            lastMove={pauseOn ? null : (room.moves[room.moves.length - 1] ?? null)}
            winLine={room.winLine}
            heat={pauseOn ? undefined : advice.heat}
            pending={pendingStone}
            hoverColor={myTurn ? room.turn : null}
            label={t('common.fiveInRowBoard')}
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
              {you === null
                ? t('online.watchingIncludingYou', { spectators: room.spectators })
                : t('online.spectatorIsSpectatorsAreWatching', { spectators: room.spectators })}
            </p>
          )}

          <div className="players" ref={cards}>
            {playerCard(1)}
            {playerCard(2)}
          </div>
          {status && (
            <div className={`status ${room.status === 'finished' ? 'over' : ''}`} role="status">
              {status}
            </div>
          )}

          {playing &&
            room.undoBy !== null &&
            you !== null &&
            token &&
            (room.undoBy === you ? (
              <div className="callout ask">
                <span>{t('online.undoRequestedWaitingForYour')}</span>
                <button className="btn sm" onClick={() => act(() => sendUndo(code, token, 'cancel'))}>
                  {t('online.cancelRequest')}
                </button>
              </div>
            ) : (
              <div className="callout ask">
                <span>{t('online.yourFriendAsksToTake')}</span>
                <ConfirmActions
                  cancelLabel={t('online.decline')}
                  confirmLabel={t('online.accept')}
                  onCancel={() => act(() => sendUndo(code, token, 'decline'))}
                  onConfirm={() => act(() => sendUndo(code, token, 'accept'))}
                  disabled={busy}
                />
              </div>
            ))}
          {playing && room.undoBy !== null && you === null && (
            <div className="callout ask">{t('online.askedToTakeBackMove', { color: colorName(room.undoBy) })}</div>
          )}

          {pauseAsked &&
            pause &&
            (you === null ? (
              <div className="callout ask">
                {t('online.askedForSecondTimeOut', { color: colorName(pause.by), seconds: pause.seconds })}
              </div>
            ) : pause.by === you ? (
              <div className="callout ask">
                <span>{t('online.askedForSecondTimeOutWaitingFor', { seconds: pause.seconds, left: pauseSecs })}</span>
                <button className="btn sm" onClick={() => act(() => sendPause(code, token, 'cancel'))}>
                  {t('online.cancelRequest')}
                </button>
              </div>
            ) : (
              <div className="callout ask">
                <span>
                  {t('online.yourFriendAsksForSecond', { seconds: pause.seconds, left: pauseSecs })}
                  <br />
                  <small className="muted">{t('online.playGoesOnMeanwhile')}</small>
                </span>
                <ConfirmActions
                  cancelLabel={t('online.decline')}
                  confirmLabel={t('online.accept')}
                  onCancel={() => act(() => sendPause(code, token, 'decline'))}
                  onConfirm={() => act(() => sendPause(code, token, 'accept'))}
                  disabled={busy}
                />
              </div>
            ))}

          {room.status === 'finished' && you !== null && token && (
            <div className="callout ask">
              {room.rematchBy === you ? (
                <>
                  <span>{t('online.rematchRequestedWaitingForYour')}</span>
                  <button className="btn sm" disabled={busy} onClick={cancelReady}>
                    {t('online.cancelRequest')}
                  </button>
                </>
              ) : (
                <>
                  <span>
                    {room.rematchBy !== null
                      ? t('online.yourFriendWantsRematchColors')
                      : t('online.playAgainWithColorsSwapped')}
                  </span>
                  <button className="btn sm primary" onClick={() => act(() => sendRematch(code, token))}>
                    {room.rematchBy !== null ? t('online.acceptRematch') : t('online.askForRematch')}
                  </button>
                </>
              )}
            </div>
          )}

          {room.status !== 'waiting' && you !== null && token && (
            <div className="play-actions">
              <button
                className="btn"
                disabled={!canAskUndo}
                onClick={() => act(() => sendUndo(code, token, 'request'))}
              >
                {t('online.askToUndo')}
              </button>
              <button className="btn" disabled={!playing || resignAsk} onClick={() => setResignAsk(true)}>
                {t('common.resign')}
              </button>
              <button
                className="btn wide"
                disabled={!playing || pauseAsk || pauseAsked || pauseOn}
                onClick={() => setPauseAsk(true)}
              >
                {t('online.askForTimeOut')}
              </button>
            </div>
          )}
          {pauseAsk && playing && you !== null && !pauseAsked && !pauseOn && (
            <div className="callout ask pause-form">
              <label className="pause-range">
                <span>{t('online.stopClocksForSeconds', { seconds: pauseSeconds })}</span>
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={pauseSeconds}
                  onChange={(e) => setPauseSeconds(Number(e.target.value))}
                  aria-label={t('online.lengthOfTimeOutSeconds')}
                />
                <small className="muted">{t('online.yourFriendHas5Seconds')}</small>
              </label>
              <ConfirmActions
                confirmLabel={t('online.sendRequest')}
                onCancel={() => setPauseAsk(false)}
                onConfirm={() => {
                  setPauseAsk(false);
                  void act(() => sendPause(code, token, 'request', pauseSeconds));
                }}
                disabled={busy}
              />
            </div>
          )}
          {resignAsk && playing && you !== null && (
            <div className="callout ask danger">
              <span>{t('online.resignThisGame')}</span>
              <ConfirmActions
                confirmLabel={t('online.yesResign')}
                onCancel={() => setResignAsk(false)}
                onConfirm={() => {
                  setResignAsk(false);
                  void act(() => sendResign(code, token));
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

          {room.status !== 'finished' && (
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
              note={you === null ? t('online.numbersOnBoardRankTop') : t('online.numbersOnBoardRankTop5Moves')}
            />
          )}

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
            back="/play?online=1"
            busy={busy}
            cancelReady={you !== null && (room.ready.includes(you) || rematchPending) ? cancelReady : undefined}
            timed={playing && room.minutes > 0}
          >
            {t('common.moveMovesPlayed', { moves: room.moves.length })}
          </RoomFooter>
        </aside>
      </div>
      {pauseOn && pause && (
        <Modal className="pause-overlay" description="pause-message" label={t('online.timeOut')}>
          <div className="pause-card" id="pause-message" tabIndex={-1}>
            <span className="tag">{t('online.timeOut')}</span>
            <div className="pause-count mono" aria-live="off">
              {pauseSecs}
            </div>
            <p>
              {you === null
                ? t('online.askedForSecondTimeOut', { color: colorName(pause.by), seconds: pause.seconds })
                : pause.by === you
                  ? t('online.youAskedForSecondTime', { seconds: pause.seconds })
                  : t('online.yourFriendAskedForSecond', { seconds: pause.seconds })}
            </p>
            <p className="muted small">{t('online.bothClocksAreStoppedBoard')}</p>
          </div>
        </Modal>
      )}
    </main>
  );
}
