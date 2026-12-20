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
import { MultiClock } from '../components/MultiClock.tsx';
import Board from '../components/Board.tsx';
import { HintBox, useAdvice } from '../components/Advice.tsx';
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
import { STONE_NAMES, stoneClass } from '../data/stones.ts';
import ConfirmActions from '../components/ConfirmActions.tsx';
import { useLang } from '../i18n.tsx';
import { PlaySkeleton } from '../components/Skeleton.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';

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
  const { t } = useLang();
  const [room, setRoom] = useState<(MultiRoomView & { received: number }) | null>(null);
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
    const received = performance.now();
    setRoom((prev) => (prev && prev.version > v.version ? prev : { ...v, received }));
    setNow(received);
  }, []);

  const { token, saved, problem, retry, act, busy, notice } = useRoomConnection(
    code,
    joinMulti,
    getMulti,
    getRoom,
    '/room/',
    accept,
  );

  // a new array arrives with every poll: key the board on its contents so the helper does not restart each second
  const movesKey = room ? `${room.moves.join(',')}|${room.by.join(',')}` : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const board = useMemo(() => boardFromSeats(room?.moves ?? [], room?.by ?? []), [movesKey]);
  const n = room?.players ?? 3;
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
    const elapsed = playing && room.turn === seat ? Math.max(0, now - room.received) : 0;
    return Math.max(0, (clock?.[seat] ?? 0) - elapsed);
  };
  const iLeft = you !== null && !!room?.out.includes(you);
  const myTurn = playing && you !== null && room?.turn === you && !iLeft && (!clock || remaining(you) > 0);
  const adviceTurn = room && room.turn > 0 ? room.turn : 1;
  const adviceActive = hint && playing && (you === null || myTurn);
  const outKey = room?.out.join(',') ?? '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const out = useMemo(() => room?.out ?? [], [outKey]);
  const advice = useAdvice(board, adviceTurn, adviceActive, hintMs, n, out);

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
        <h1>{t('ไม่พบห้องนี้', 'Room not found')}</h1>
        <p className="muted intro">
          {t(
            `ไม่มีห้องรหัส ${code} รหัสอาจพิมพ์ผิด หรือห้องถูกลบไปแล้วเพราะไม่มีการเล่นเกิน 24 ชั่วโมง`,
            `There is no room ${code}. The code may be mistyped, or the room was removed after 24 hours without play.`,
          )}
        </p>
        <Link to="/multi" className="btn primary">
          {t('กลับไปสร้างห้องใหม่', 'Back to create a room')}
        </Link>
      </main>
    );
  }
  if (!room) {
    // the room's layout in gray until the server answers, so the board and panel appear in place
    return (
      <PlaySkeleton
        message={
          problem === 'network'
            ? t('ติดต่อ server ไม่ได้ กำลังลองใหม่…', 'Could not reach the server. Retrying…')
            : t('กำลังเข้าห้อง…', 'Entering the room…')
        }
      />
    );
  }

  const colorName = (p: number) => t(STONE_NAMES[p][0], STONE_NAMES[p][1]);
  const seatName = (p: number) => (p === you ? t('คุณ', 'You') : t(`ผู้เล่น ${p}`, `Player ${p}`));
  const seatFull = (p: number) => t(`ผู้เล่น ${p} (${colorName(p)})`, `Player ${p} (${colorName(p)})`);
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
    status = taken < n ? t(`เข้าห้องแล้ว ${taken}/${n} คน`, `${taken}/${n} players joined`) : '';
  } else if (playing) {
    if (pending !== null && myTurn)
      status = t(`แตะ ${cellLabel(pending)} อีกครั้งเพื่อยืนยัน`, `Tap ${cellLabel(pending)} again to confirm`);
    else if (myTurn) status = t(`ตาของคุณ (${colorName(room.turn)})`, `Your move (${colorName(room.turn)})`);
    else if (clock && room.turn === you && remaining(you) === 0)
      status = t('หมดเวลา กำลังรอผลจากห้อง…', 'Time is up. Waiting for the room to update…');
    else if (you === null || iLeft) status = t(`ตาของ${seatFull(room.turn)}`, `${seatFull(room.turn)} to move`);
    else status = t(`รอ${seatFull(room.turn)} เดิน…`, `Waiting for ${seatFull(room.turn)}…`);
  } else if (room.winner === 0) {
    status = t('เสมอ กระดานเต็ม', 'Draw: the board is full');
  } else {
    const w = room.winner as number;
    const why =
      room.reason === 'last'
        ? t('เหลือเป็นคนสุดท้าย', 'last player remaining')
        : room.reason === 'time'
          ? t('คู่แข่งคนสุดท้ายหมดเวลา', 'the last opponent ran out of time')
          : t('เรียงครบ 5 ตัว', 'five in a row');
    status =
      w === you
        ? t(`คุณชนะ 🎉 · ${why}`, `You win 🎉 · ${why}`)
        : t(`${seatFull(w)} ชนะ · ${why}`, `${seatFull(w)} wins · ${why}`);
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
            label={t(`กระดานหมากห้าตัว ${n} คน`, `Five-in-a-row board, ${n} players`)}
          />
        </div>
        <aside className="play-side">
          <div className="room-head">
            <span className="muted small">{t('รหัสห้อง', 'Room code')}</span>
            <b className="room-code mono">{code}</b>
            <button className="btn sm" onClick={copy}>
              {copied ? t('คัดลอกแล้ว', 'Copied') : t('คัดลอกลิงก์', 'Copy link')}
            </button>
            {you === null && <span className="pill">{t('กำลังดู', 'Watching')}</span>}
          </div>
          {showLink && <div className="mono small link-text">{link}</div>}
          {!saved && you !== null && (
            <p className="notice small" role="status">
              {t(
                'บันทึกที่นั่งในเบราว์เซอร์ไม่ได้ โปรดเปิดหน้านี้ไว้ หากโหลดใหม่อาจกลับมานั่งที่เดิมไม่ได้',
                'Your browser could not save this seat. Keep this tab open. Refreshing may lose your seat.',
              )}
            </p>
          )}
          {room.spectators > 0 && (
            <p className="spectators small">
              <i className="eye" aria-hidden="true" />
              {t(`มีผู้ชม ${room.spectators} คน`, `${room.spectators} watching`)}
            </p>
          )}

          <div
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
                          title={room.online[p] ? t('ออนไลน์', 'Online') : t('ไม่ได้เชื่อมต่อ', 'Offline')}
                        />
                      )}
                    </b>
                    <span className="muted small">
                      {!room.joined[p]
                        ? t('ยังไม่เข้าห้อง', 'not here yet')
                        : out
                          ? expired
                            ? t('หมดเวลา', 'Out of time')
                            : t('ถอนตัวแล้ว', 'withdrew')
                          : colorName(p)}
                      {room.first === p && playing && !out ? t(' · เดินก่อน', ' · first') : ''}
                    </span>
                  </div>
                  {clock && <MultiClock ms={remaining(p)} />}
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
              <span>
                {t(
                  'ถอนตัวจากเกมนี้ไหม? คุณยังดูเกมในห้องนี้ได้ หมากของคุณจะอยู่บนกระดาน แต่คุณจะเดินต่อไม่ได้จนกว่าจะเริ่มเกมใหม่',
                  'Withdraw from this game? You can stay and watch. Your stones remain on the board, but you can’t play again until the next game.',
                )}
              </span>
              <ConfirmActions
                confirmLabel={t('ยืนยันถอนตัว', 'Yes, withdraw')}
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
          {problem === 'network' && (
            <p className="notice small">{t('การเชื่อมต่อมีปัญหา กำลังลองใหม่…', 'Connection problem. Retrying…')}</p>
          )}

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
                room.status === 'waiting'
                  ? t('จะเริ่มแนะนำเมื่อเกมเริ่ม', 'Advice starts when the game does.')
                  : t('จะแนะนำเมื่อถึงตาคุณ', 'Advice appears on your turn.')
              }
              note={t(
                'ตัวเลขบนกระดานคืออันดับ 1–5 ของตาที่น่าเดิน ตัวช่วยสมมติว่าผู้เล่นคนอื่นทุกคนร่วมมือกันให้คุณแพ้ (paranoid) คำแนะนำแสดงเฉพาะบนเครื่องนี้ คนอื่นไม่เห็น',
                'Numbers on the board rank the top 5 moves. The helper assumes everyone else teams up against you (paranoid). Advice shows on this device only; nobody else sees it.',
              )}
            />
          )}

          {you !== null && token && playing && !iLeft && (
            <div className="play-actions">
              <button className="btn wide" disabled={leaveAsk} onClick={() => setLeaveAsk(true)}>
                {t('ถอนตัวจากเกมนี้', 'Withdraw from game')}
              </button>
            </div>
          )}
          <label className="check small">
            <input type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} />
            <span>{t('หมายเลขผู้เล่นบนหมาก', 'Player numbers on the stones')}</span>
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
            <span>{t('แตะสองครั้งเพื่อยืนยันการวางหมาก', 'Tap twice to confirm a move')}</span>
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
            {t(
              `เดินไปแล้ว ${room.moves.length} ตา · ${n} คน`,
              `${room.moves.length} move${room.moves.length === 1 ? '' : 's'} played · ${n} players`,
            )}
            {room.skipped > 0 &&
              t(
                ` · ข้ามตาผู้เล่นที่หลุดไป ${room.skipped} ครั้ง`,
                ` · ${room.skipped} turn${room.skipped === 1 ? '' : 's'} skipped for players who dropped out`,
              )}
          </RoomFooter>
          <p className="muted small">
            {t(
              'ไม่มีนาฬิกา ไม่มีขอย้อนตา ผู้เล่นที่หลุดการเชื่อมต่อเกิน 30 วินาทีจะถูกข้ามตาเมื่อตานั้นรอมาแล้ว 15 วินาที และกลับมาเล่นต่อได้',
              'No clocks and no take-backs. A player who has been disconnected for 30 seconds loses their turn once it has waited 15 seconds, and can carry on when they are back.',
            )}
          </p>
        </aside>
      </div>
    </main>
  );
}
