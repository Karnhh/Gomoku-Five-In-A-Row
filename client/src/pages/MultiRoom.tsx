// A 3–8 player game across devices. The server (server/src/multigame.ts) is the
// judge; this page joins a seat, polls once a second and sends moves. Like the
// two-player room, the next-move helper runs on this device only.
import type { CSSProperties } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { cellLabel } from '@gomoku/shared/rules';
import { MIN_PLAYERS, boardFromSeats } from '@gomoku/shared/multi';
import type { AdviceInfo } from '@gomoku/shared/room';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import Board from '../components/Board.tsx';
import { HintBox, useAdvice } from '../components/Advice.tsx';
import type { ApiError } from '../online/api.ts';
import { getRoom, saveToken, seatKey } from '../online/api.ts';
import {
  getMulti,
  joinMulti,
  sendMultiLeave,
  sendMultiMove,
  sendMultiNewGame,
  sendMultiStart,
} from '../online/multiApi.ts';
import { STONE_NAMES, stoneClass } from '../data/stones.ts';
import { useLang } from '../i18n.tsx';
import { PlaySkeleton } from '../components/Skeleton.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';

/** How often the room is read from the server. */
const POLL_MS = 1000;

/** A 3–8 player online room, for a player or a spectator. */
export default function MultiRoom() {
  const fitBoard = useBoardFit();
  const { t } = useLang();
  const navigate = useNavigate();
  const code = (useParams().code ?? '').toUpperCase();
  const [token, setToken] = useState<string>(() => seatKey(code));
  const [joined, setJoined] = useState(false);
  const [room, setRoom] = useState<MultiRoomView | null>(null);
  const [problem, setProblem] = useState<'notfound' | 'network' | null>(null);
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [copied, setCopied] = useState(false);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [hint, setHint] = useState(false);
  const [hintMs, setHintMs] = useState(1000);
  const timeChanges = useRef(0);
  const stopPresses = useRef(0);
  const acting = useRef(false);

  const accept = useCallback((v: MultiRoomView) => {
    setRoom((prev) => (prev && prev.game === v.game && prev.version > v.version ? prev : v)); // ignore stale polls
    setProblem(null);
  }, []);

  // Take a seat (or learn that we watch). A code that belongs to a two-player room goes there instead.
  useEffect(() => {
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const key = seatKey(code);
    const attempt = () => {
      joinMulti(code, key)
        .then((r) => {
          if (!alive) return;
          if ('token' in r) {
            saveToken(code, r.token);
            setToken(r.token);
          } else setToken(key);
          setJoined(true);
        })
        .catch((e: ApiError) => {
          if (!alive) return;
          if (e.status === 404) {
            // the code may belong to a two-player room; only a second 404 means there is no room
            getRoom(code, null)
              .then(() => {
                if (alive) navigate(`/room/${code}`, { replace: true });
              })
              .catch((e2: ApiError) => {
                if (!alive) return;
                if (e2.status === 404) {
                  setProblem('notfound');
                  return;
                }
                setProblem('network');
                retry = setTimeout(attempt, 2000);
              });
            return;
          }
          setProblem('network');
          retry = setTimeout(attempt, 2000);
        });
    };
    attempt();
    return () => {
      alive = false;
      clearTimeout(retry);
    };
  }, [code, navigate]);

  useEffect(() => {
    if (!joined) return;
    let alive = true;
    const poll = () => {
      if (acting.current) return;
      getMulti(code, token)
        .then((v) => {
          if (alive) accept(v);
        })
        .catch((e: ApiError) => {
          if (!alive) return;
          if (e.status === 404) {
            // the room is gone (expired or removed): stop asking, so a forgotten tab costs the server nothing
            clearInterval(id);
            setProblem('notfound');
          } else setProblem('network');
        });
    };
    const id = setInterval(poll, POLL_MS);
    poll();
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [joined, code, token, accept]);

  // a new array arrives with every poll: key the board on its contents so the helper does not restart each second
  const movesKey = room ? `${room.moves.join(',')}|${room.by.join(',')}` : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const board = useMemo(() => boardFromSeats(room?.moves ?? [], room?.by ?? []), [movesKey]);
  const n = room?.players ?? 3;
  const you = room?.you ?? null;
  const playing = room?.status === 'playing';
  const iLeft = you !== null && !!room?.out.includes(you);
  const myTurn = playing && you !== null && room?.turn === you && !iLeft;
  const adviceTurn = room && room.turn > 0 ? room.turn : 1;
  const adviceActive = hint && playing && (you === null || myTurn);
  const outKey = room?.out.join(',') ?? '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const out = useMemo(() => room?.out ?? [], [outKey]);
  const advice = useAdvice(board, adviceTurn, adviceActive, hintMs, n, out);

  const moveCount = room?.moves.length ?? 0;
  useEffect(() => setPending(null), [moveCount, room?.game, room?.turn]);
  useEffect(() => setLeaveAsk(false), [room?.status, room?.game]);

  async function act(fn: () => Promise<MultiRoomView>) {
    if (acting.current) return;
    acting.current = true;
    setNotice('');
    try {
      accept(await fn());
    } catch (e) {
      const err = e as ApiError;
      if (err.room) accept(err.room as unknown as MultiRoomView);
      setNotice(
        err.status === 0
          ? t('ติดต่อ server ไม่ได้ ลองอีกครั้ง', 'Could not reach the server. Try again.')
          : t('ทำรายการไม่สำเร็จ สถานะของห้องเปลี่ยนไปแล้ว', 'That did not go through: the room has changed.'),
      );
    } finally {
      acting.current = false;
    }
  }

  const tapRef = useRef<(cell: number) => void>(() => {});
  const onTap = useCallback((cell: number) => tapRef.current(cell), []);
  const turn = room?.turn;
  const pendingAt = useMemo(
    () => (pending !== null && turn !== undefined ? { cell: pending, color: turn } : null),
    [pending, turn],
  );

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
  const taken = room.joined.filter(Boolean).length;
  // a room of 3 starts by itself when full, so starting early only exists for 4 or more seats
  const earlyStart = n > MIN_PLAYERS;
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
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  let status: string;
  if (room.status === 'waiting') {
    status = t(`รอผู้เล่นเข้าห้อง (${taken}/${n})…`, `Waiting for players (${taken}/${n})…`);
  } else if (playing) {
    if (pending !== null && myTurn)
      status = t(`แตะ ${cellLabel(pending)} อีกครั้งเพื่อยืนยัน`, `Tap ${cellLabel(pending)} again to confirm`);
    else if (myTurn) status = t(`ตาของคุณ (${colorName(room.turn)})`, `Your move (${colorName(room.turn)})`);
    else if (you === null || iLeft) status = t(`ตาของ${seatFull(room.turn)}`, `${seatFull(room.turn)} to move`);
    else status = t(`รอ${seatFull(room.turn)} เดิน…`, `Waiting for ${seatFull(room.turn)}…`);
  } else if (room.winner === 0) {
    status = t('เสมอ กระดานเต็ม', 'Draw: the board is full');
  } else {
    const w = room.winner as number;
    const why =
      room.reason === 'last' ? t('ผู้เล่นคนอื่นออกจากเกมหมดแล้ว', 'everyone else left') : t('เรียงครบ 5 ตัว', 'five in a row');
    status =
      w === you
        ? t(`คุณชนะ 🎉 · ${why}`, `You win 🎉 · ${why}`)
        : t(`${seatFull(w)} ชนะ · ${why}`, `${seatFull(w)} wins · ${why}`);
  }

  return (
    <main className="page play-page" ref={fitBoard}>
      <div className="play-layout">
        <div className="play-board">
          {room.status === 'waiting' && (
            <div className="invite">
              <span>{t('ส่งรหัสนี้ให้เพื่อน', 'Share this room code')}</span>
              <strong className="mono">{code}</strong>
              <button className="btn primary" onClick={copy}>
                {copied ? t('คัดลอกแล้ว', 'Copied') : t('คัดลอกลิงก์', 'Copy link')}
              </button>
            </div>
          )}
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
          {room.spectators > 0 && (
            <p className="spectators small">
              <i className="eye" aria-hidden="true" />
              {t(`มีผู้ชม ${room.spectators} คน`, `${room.spectators} watching`)}
            </p>
          )}

          {room.status === 'waiting' && (
            <div className="callout room-wait">
              {t(
                `ส่งรหัสหรือลิงก์นี้ให้เพื่อน เกมเริ่มเองเมื่อครบ ${n} คน`,
                `Send this code or link to your friends. The game starts by itself once all ${n} are in.`,
              )}
              <div className="mono small link-text">{link}</div>
              {earlyStart && you !== null && (you === room.host || room.hostAway) && token && (
                <div className="callout-actions">
                  <button
                    className="btn sm primary"
                    disabled={taken < MIN_PLAYERS}
                    onClick={() => act(() => sendMultiStart(code, token))}
                  >
                    {t(`เริ่มเลยกับ ${taken} คน`, `Start now with ${taken}`)}
                  </button>
                  <span className="muted small">
                    {taken < MIN_PLAYERS
                      ? t(`ต้องมีอย่างน้อย ${MIN_PLAYERS} คน`, `At least ${MIN_PLAYERS} players are needed`)
                      : t('ไม่ต้องรอจนครบ', 'No need to wait for every seat')}
                  </span>
                </div>
              )}
              {earlyStart && you !== null && you !== room.host && !room.hostAway && (
                <div className="muted small">
                  {t('หรือรอให้ผู้เล่น 1 (คนสร้างห้อง) กดเริ่มก่อนครบ', 'Or player 1, who created the room, can start it early.')}
                </div>
              )}
              {earlyStart && you !== null && you !== room.host && room.hostAway && (
                <div className="muted small">
                  {t(
                    'ผู้เล่น 1 ไม่ได้เชื่อมต่อมาสักพัก ใครในห้องก็กดเริ่มได้',
                    'Player 1 has been away for a while, so anyone here can start.',
                  )}
                </div>
              )}
            </div>
          )}

          <div
            className={`players multi room n${n}`}
            style={{ '--half': Math.ceil(n / 2) } as CSSProperties}
            role="list"
          >
            {seats.map((p) => {
              const out = room.out.includes(p);
              return (
                <div
                  key={p}
                  role="listitem"
                  className={`player ${p === you ? 'me' : ''} ${room.joined[p] ? '' : 'empty'} ${playing && room.turn === p ? 'active' : ''} ${room.status === 'finished' && room.winner === p ? 'winner' : ''} ${out ? 'out' : ''}`}
                >
                  <span className={`chip-stone ${stoneClass(p)}`} data-seat={p} />
                  <div className="player-info">
                    <b>
                      <span className="seat-name">{seatName(p)}</span>{' '}
                      <i
                        className={`dot ${room.online[p] ? 'on' : ''}`}
                        title={room.online[p] ? t('ออนไลน์', 'online') : t('ไม่ได้เชื่อมต่อ', 'not connected')}
                      />
                    </b>
                    <span className="muted small">
                      {!room.joined[p]
                        ? t('ยังไม่เข้าห้อง', 'not here yet')
                        : out
                          ? t('ออกจากเกมแล้ว', 'left the game')
                          : colorName(p)}
                      {room.first === p && playing && !out ? t(' · เดินก่อน', ' · first') : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className={`status ${room.status === 'finished' ? 'over' : ''}`} role="status" aria-live="polite">
            {status}
          </div>

          {room.status === 'finished' && you !== null && token && (
            <div className="callout ask">
              <span>
                {t(
                  `เล่นอีกเกม ผู้เล่น ${(room.first % n) + 1} จะได้เดินก่อน`,
                  `Play again: player ${(room.first % n) + 1} moves first`,
                )}
              </span>
              <button className="btn sm primary" onClick={() => act(() => sendMultiNewGame(code, token))}>
                {t('เริ่มเกมใหม่', 'New game')}
              </button>
            </div>
          )}
          {leaveAsk && playing && you !== null && token && (
            <div className="callout ask danger">
              <span>
                {t(
                  'ออกจากเกมนี้ใช่ไหม หมากของคุณจะอยู่บนกระดานต่อ แต่จะไม่ได้เดินอีกในเกมนี้',
                  'Leave this game? Your stones stay on the board, but you will not move again in this game.',
                )}
              </span>
              <button
                className="btn sm primary"
                onClick={() => {
                  setLeaveAsk(false);
                  void act(() => sendMultiLeave(code, token));
                }}
              >
                {t('ยืนยัน ออกจากเกม', 'Yes, leave')}
              </button>
              <button className="btn sm" onClick={() => setLeaveAsk(false)}>
                {t('ยกเลิก', 'Cancel')}
              </button>
            </div>
          )}
          {notice && <p className="notice small">{notice}</p>}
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
                {t('ออกจากเกมนี้', 'Leave this game')}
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
          <p className="muted small">
            {t(
              `เดินไปแล้ว ${room.moves.length} ตา · ${n} คน`,
              `${room.moves.length} move${room.moves.length === 1 ? '' : 's'} played · ${n} players`,
            )}
            {room.skipped > 0 &&
              t(
                ` · ข้ามตาผู้เล่นที่หลุดไป ${room.skipped} ครั้ง`,
                ` · ${room.skipped} turn${room.skipped === 1 ? '' : 's'} skipped for players who dropped out`,
              )}
            {' · '}
            <Link className="inline-link" to="/multi">
              {t('ออกจากห้อง', 'Leave room')}
            </Link>
          </p>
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
