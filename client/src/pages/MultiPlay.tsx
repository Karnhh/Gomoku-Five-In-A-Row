// The 3–8 player page (/multi): the same 15×15 board, one color per player,
// turns in order 1, 2, …, n, and the first five in a row wins. Played on one
// device here, or across devices through an online room (MultiRoom.tsx). The
// next-move helper is the paranoid α–β search (ai/game-playing/multi.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cellLabel, isValidMove } from '@gomoku/shared/rules';
import { MAX_PLAYERS, MIN_PLAYERS, boardFromSeats, outcomeAfter } from '@gomoku/shared/multi';
import { isRoomCode } from '@gomoku/shared/room';
import Board from '../components/Board.tsx';
import { HintBox, useAdvice } from '../components/Advice.tsx';
import { MultiClock, MultiClockOptions } from '../components/MultiClock.tsx';
import { Modes } from '../components/Studio.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';
import { STONE_NAMES, stoneClass } from '../data/stones.ts';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { ApiError, roomProblem, saveToken, seatKey } from '../online/api.ts';
import { OnlineNotice } from '../online/SeatControls.tsx';
import { createMulti } from '../online/multiApi.ts';
import { useLang } from '../i18n.tsx';
import { useGameExit } from '../useGameExit.tsx';

/** Choices made before the game. */
interface Settings {
  players: number;
  minutes: number;
  /** tap twice to place a stone */
  confirm: boolean;
  /** show the helper's suggestion for the player to move */
  hint: boolean;
  /** the helper's thinking time in ms */
  hintMs: number;
  /** player numbers on the stones */
  numbers: boolean;
}

type Result = { winner: number; reason: 'five' | 'draw' | 'time'; line?: number[] };

interface Game {
  players: number;
  moves: number[];
  by: number[];
  turn: number;
  turnStartedAt: number;
  clock: number[] | null;
  out: number[];
  result: Result | null;
}

function nextTurn(game: Game): number {
  for (let offset = 1; offset <= game.players; offset++) {
    const seat = ((game.turn - 1 + offset) % game.players) + 1;
    if (!game.out.includes(seat)) return seat;
  }
  return game.turn;
}

function clockAt(game: Game, now: number): number[] | null {
  if (!game.clock || game.result) return game.clock;
  const clock = [...game.clock];
  clock[game.turn] = Math.max(0, clock[game.turn] - Math.max(0, now - game.turnStartedAt));
  return clock;
}

function expireTurn(game: Game, now: number): Game {
  const clock = clockAt(game, now);
  if (game.result || clock?.[game.turn] !== 0) return game;
  const next = { ...game, clock, out: [...game.out, game.turn], turnStartedAt: now };
  const turn = nextTurn(next);
  return next.out.length === game.players - 1
    ? { ...next, result: { winner: turn, reason: 'time' } }
    : { ...next, turn };
}

/** The player counts offered: 3 to 8. */
const COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

/** The 3–8 player page: choose the number of players, then play on one device or create an online room. */
export default function MultiPlay() {
  const fitBoard = useBoardFit();
  const { t } = useLang();
  const [settings, setSettings] = useState<Settings>({
    players: 4,
    minutes: 0,
    confirm: true,
    hint: false,
    hintMs: 1000,
    numbers: true,
  });
  const [game, setGame] = useState<Game | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  const n = game?.players ?? settings.players;
  const board = useMemo(() => boardFromSeats(game?.moves ?? [], game?.by ?? []), [game?.moves, game?.by]);
  const turn = game?.turn ?? 1;
  const running = !!game && !game.result;
  const { requestExit, exitDialog } = useGameExit(running && game.moves.length > 0);
  const { hint, hintMs } = settings;
  const advice = useAdvice(board, turn, running && hint, hintMs, n, game?.out);
  const ticking = running && !!game.clock;
  const clock = game ? clockAt(game, now) : null;
  useEffect(() => {
    if (!ticking) return;
    const interval = setInterval(() => {
      const time = performance.now();
      setNow(time);
      setGame((current) => (current ? expireTurn(current, time) : current));
    }, 200);
    return () => clearInterval(interval);
  }, [ticking]);
  useEffect(() => setPending(null), [turn, running]);

  const colorName = (p: number) => t(STONE_NAMES[p][0], STONE_NAMES[p][1]);
  const playerName = (p: number) => t(`ผู้เล่น ${p}`, `Player ${p}`);

  function start() {
    const time = performance.now();
    setNow(time);
    setGame({
      players: settings.players,
      moves: [],
      by: [],
      turn: 1,
      turnStartedAt: time,
      clock: settings.minutes ? [0, ...Array<number>(settings.players).fill(settings.minutes * 60_000)] : null,
      out: [],
      result: null,
    });
    setPending(null);
    window.scrollTo({ top: 0 });
  }

  function place(cell: number) {
    setPending(null);
    const time = performance.now();
    setGame((g) => {
      if (!g || g.result) return g;
      const settled = expireTurn(g, time);
      if (settled !== g || g.turn !== turn) return settled;
      const b = boardFromSeats(g.moves, g.by);
      if (!isValidMove(b, cell)) return g;
      b[cell] = g.turn;
      const out = outcomeAfter(b, cell);
      const result: Result | null = !out
        ? null
        : out.kind === 'five'
          ? { winner: out.winner, reason: 'five', line: out.line }
          : { winner: 0, reason: 'draw' };
      return {
        ...g,
        clock: clockAt(g, time),
        turnStartedAt: time,
        turn: result ? g.turn : nextTurn(g),
        moves: [...g.moves, cell],
        by: [...g.by, g.turn],
        result,
      };
    });
  }

  function tap(cell: number) {
    if (!running) return;
    if (!settings.confirm || pending === cell) place(cell);
    else setPending(cell);
  }
  // a stable handler, so the board is drawn again only when what it shows changes
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const onTap = useCallback((cell: number) => tapRef.current(cell), []);
  const pendingStone = useMemo(
    () => (pending !== null && running ? { cell: pending, color: turn } : null),
    [pending, running, turn],
  );

  function undo() {
    setPending(null);
    const time = performance.now();
    setGame((g) => {
      if (!g || g.result?.reason === 'time') return g;
      const settled = expireTurn(g, time);
      if (settled !== g) return settled;
      const previous = g.by.at(-1);
      if (previous === undefined || g.out.includes(previous)) return g;
      return {
        ...g,
        moves: g.moves.slice(0, -1),
        by: g.by.slice(0, -1),
        clock: clockAt(g, time),
        turnStartedAt: time,
        turn: previous,
        result: null,
      };
    });
  }

  const setNumbers = (on: boolean) => setSettings((s) => ({ ...s, numbers: on }));

  // ---------- setup screen ----------
  if (!game) {
    return (
      <main className="page play-setup multi-setup">
        <h1>{t('เริ่มเกมใหม่', 'New game')}</h1>
        <Modes mode="multi" />
        <section className="card setup-card multi-count">
          <div className="field">
            <span className="field-label" id="player-count">
              {t('จำนวนผู้เล่น', 'Number of players')}
            </span>
            <div className="seg player-count-options" role="group" aria-labelledby="player-count">
              {COUNTS.map((k) => (
                <button
                  key={k}
                  aria-pressed={settings.players === k}
                  onClick={() => setSettings((s) => ({ ...s, players: k }))}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
          <MultiClockOptions
            minutes={settings.minutes}
            onChange={(minutes) => setSettings((s) => ({ ...s, minutes }))}
          />
          <ol className="multi-roster" aria-label={t('สีของผู้เล่นแต่ละคน', 'Each player’s color')}>
            {Array.from({ length: settings.players }, (_, i) => i + 1).map((p) => (
              <li key={p}>
                <span className={`chip-stone sm ${stoneClass(p)}`} /> {playerName(p)} · {colorName(p)}
              </li>
            ))}
          </ol>
        </section>
        <div className="setup-grid">
          <section className="card setup-card">
            <h2>{t('บนเครื่องเดียว', 'One device')}</h2>
            <p className="muted">
              {t(
                'ผลัดกันเล่นบนเครื่องนี้ ส่งต่อให้คนถัดไปทุกตาตามลำดับสี ใครเรียงได้ 5 ตัวก่อนชนะ',
                'Take turns on this device, passing it on in color order. First to five in a row wins.',
              )}
            </p>
            <button className="btn primary big" onClick={start}>
              {t(`เริ่มเกม ${settings.players} คน`, `Start a ${settings.players}-player game`)}
            </button>
            {/* the extras sit under the main button, level with the room-code row beside it */}
            <div className="card-extra">
              <details>
                <summary>{t('ตั้งค่าเกม', 'Game settings')}</summary>
                <label className="check">
                  <input type="checkbox" checked={settings.numbers} onChange={(e) => setNumbers(e.target.checked)} />
                  <span>
                    {t(
                      'แสดงหมายเลขผู้เล่นบนหมาก (ช่วยแยกสี)',
                      'Show player numbers on the stones (helps tell colors apart)',
                    )}
                  </span>
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={settings.hint}
                    onChange={(e) => setSettings((s) => ({ ...s, hint: e.target.checked }))}
                  />
                  <span>
                    {t(
                      'แสดงคำแนะนำตาต่อไป (เปิดหรือปิดระหว่างเล่นได้)',
                      'Show next-move advice (can be switched during play)',
                    )}
                  </span>
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={settings.confirm}
                    onChange={(e) => setSettings((s) => ({ ...s, confirm: e.target.checked }))}
                  />
                  <span>{t('แตะสองครั้งเพื่อยืนยันการวางหมาก', 'Tap twice to confirm a move')}</span>
                </label>
              </details>
            </div>
          </section>
          {ONLINE_ENABLED && <OnlineMulti players={settings.players} minutes={settings.minutes} />}
          <details className="card setup-card">
            <summary>{t('AI คิดอย่างไรเมื่อเล่นหลายคน', 'How multiplayer advice works')}</summary>
            <p className="muted">
              {t(
                'minimax และ α–β ในหน้าทฤษฎีใช้กับเกมสองฝ่าย ที่ฝ่ายหนึ่งได้เท่ากับอีกฝ่ายเสีย เมื่อมี 3 คนขึ้นไป ตัวช่วยจึงใช้สมมติฐานแบบ paranoid: มองว่าผู้เล่นคนอื่นทุกคนเป็นทีมเดียวกันที่พยายามให้คนที่กำลังจะเดินแพ้ เกมจึงกลับเป็นสองฝ่าย และใช้ α–β ตัวเดิมได้',
                'Minimax and α–β on the Theory page are for two sides whose gains are each other’s losses. With 3 or more players the helper makes the paranoid assumption: every other player is on one team trying to make the player to move lose. That turns the game back into two sides, so the same α–β works.',
              )}
            </p>
            <p className="muted small">
              {t(
                'ข้อดีคือระวังภัยจากทุกคน แม้คนที่ยังไม่ถึงตา ข้อเสียคือมองโลกในแง่ร้ายเกินจริง เพราะคู่แข่งจริงก็อยากชนะเอง ไม่ได้ร่วมมือกัน และยิ่งคนมาก ตัวช่วยยิ่งมองไปข้างหน้าได้น้อยรอบ',
                'It watches for threats from everyone, even players whose turn is a while away. The cost is pessimism: real opponents each want to win and do not team up, and the more players there are, the fewer full rounds the helper can look ahead.',
              )}
            </p>
            <Link className="btn sm" to="/play">
              {t('← กลับไปเล่น 2 คน', '← Back to two players')}
            </Link>
          </details>
        </div>
      </main>
    );
  }

  // ---------- game screen ----------
  const res = game.result;
  const lastPlayer = game.by.at(-1);
  const canUndo = lastPlayer !== undefined && !game.out.includes(lastPlayer) && res?.reason !== 'time';

  let status: string;
  if (!res) {
    status =
      pending !== null
        ? t(`แตะ ${cellLabel(pending)} อีกครั้งเพื่อยืนยัน`, `Tap ${cellLabel(pending)} again to confirm`)
        : t(`ตาของ${playerName(turn)} (${colorName(turn)})`, `${playerName(turn)} to move (${colorName(turn)})`);
  } else if (res.winner === 0) {
    status = t('เสมอ กระดานเต็ม', 'Draw: the board is full');
  } else {
    const why =
      res.reason === 'time'
        ? t('ผู้เล่นคนอื่นหมดเวลา', 'everyone else ran out of time')
        : t('เรียงครบ 5 ตัว', 'five in a row');
    status = t(
      `${playerName(res.winner)} (${colorName(res.winner)}) ชนะ · ${why}`,
      `${playerName(res.winner)} (${colorName(res.winner)}) wins · ${why}`,
    );
  }

  return (
    <main className="page play-page" ref={fitBoard}>
      <div className="play-layout">
        <div className="play-board">
          <Board
            board={board}
            onPlay={running ? onTap : undefined}
            lastMove={game.moves[game.moves.length - 1] ?? null}
            winLine={res?.line}
            heat={advice.heat}
            pending={pendingStone}
            hoverColor={running ? turn : null}
            stoneNumbers={settings.numbers}
            label={t(`กระดานหมากห้าตัว ${n} คน`, `Five-in-a-row board, ${n} players`)}
          />
        </div>
        <aside className="play-side">
          <div
            className={`players multi n${n}${clock ? ' timed' : ''}`}
            style={{ '--half': Math.ceil(n / 2) } as CSSProperties}
            role="list"
          >
            {Array.from({ length: n }, (_, i) => i + 1).map((p) => (
              <div
                key={p}
                role="listitem"
                className={`player ${!res && turn === p ? 'active' : ''} ${res && res.winner === p ? 'winner' : ''} ${game.out.includes(p) ? 'out' : ''}`}
              >
                <span className={`chip-stone ${stoneClass(p)}`} data-seat={p} />
                <div className="player-info">
                  <b>{playerName(p)}</b>
                  <span className="muted small">
                    {game.out.includes(p) ? t('หมดเวลา', 'Out of time') : colorName(p)}
                  </span>
                </div>
                {clock && <MultiClock ms={clock[p]} />}
              </div>
            ))}
          </div>
          <div className={`status ${res ? 'over' : ''}`} role="status" aria-live="polite">
            {status}
          </div>
          <HintBox
            on={hint}
            onToggle={(on) => setSettings((s) => ({ ...s, hint: on }))}
            timeMs={hintMs}
            onTime={(ms) => setSettings((s) => ({ ...s, hintMs: ms }))}
            advice={advice}
            active={running && hint}
            note={t(
              'ตัวเลขบนกระดานคืออันดับ 1–5 ของตาที่น่าเดินสำหรับผู้เล่นที่กำลังจะเดิน ตัวช่วยสมมติว่าคนอื่นทุกคนร่วมมือกันให้คนนี้แพ้ (paranoid) "ชนะ" จึงหมายถึงชนะได้แม้ทุกคนรุมกัน ส่วน "แพ้" หมายถึงถ้าคนอื่นรุมกันจะมีคนเรียงห้าได้ ทุกคนเห็นคำแนะนำเดียวกัน',
              'Numbers on the board rank the top 5 moves for the player to move. The helper assumes everyone else teams up against that player (paranoid), so WIN means a win even if they all gang up, and LOSS means that together they can get one of them a five. Everyone sees the same advice.',
            )}
          />
          <label className="check">
            <input type="checkbox" checked={settings.numbers} onChange={(e) => setNumbers(e.target.checked)} />
            <span>{t('หมายเลขผู้เล่นบนหมาก', 'Player numbers on the stones')}</span>
          </label>
          <div className="play-actions">
            <button className="btn" onClick={undo} disabled={!canUndo}>
              {t('ย้อนตา', 'Undo')}
            </button>
            <button className="btn primary" onClick={() => requestExit(start)}>
              {t('เกมใหม่', 'New game')}
            </button>
            <button
              className="btn wide"
              onClick={() =>
                requestExit(() => {
                  setGame(null);
                  setPending(null);
                })
              }
            >
              {t('ตั้งค่า', 'Settings')}
            </button>
          </div>
          <p className="muted small">
            {t(
              `เดินไปแล้ว ${game.moves.length} ตา · ${n} คน`,
              `${game.moves.length} move${game.moves.length === 1 ? '' : 's'} played · ${n} players`,
            )}
          </p>
        </aside>
      </div>
      {exitDialog}
    </main>
  );
}

/** Create a room for n players on their own devices, or join one with its code. */
function OnlineMulti({ players, minutes }: { players: number; minutes: number }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<'network' | 'disabled' | 'other' | null>(null);

  async function create() {
    setBusy(true);
    setFailed(null);
    try {
      const r = await createMulti(players, minutes);
      saveToken(r.code, r.token);
      navigate(`/multi/${r.code}`);
    } catch (e) {
      setFailed(
        roomProblem(e) === 'disabled' ? 'disabled' : e instanceof ApiError && e.status === 0 ? 'network' : 'other',
      );
      setBusy(false);
    }
  }

  const clean = code.trim().toUpperCase();
  return (
    <section className="card setup-card online-card">
      <h2>{t('คนละเครื่อง (ออนไลน์)', 'Separate devices (online)')}</h2>
      <p className="muted">
        {t(
          `ส่งรหัสห้องให้เพื่อน เกมจะเริ่มเมื่อทั้ง ${players} คนกดพร้อมเล่น`,
          `Share the room code. The game starts when all ${players} players select Ready.`,
        )}
        {players > MIN_PLAYERS
          ? t(
              ` ถ้ามีอย่างน้อย ${MIN_PLAYERS} คนและทุกคนในห้องพร้อม เจ้าของห้องเริ่มก่อนได้`,
              ` The host can start early with at least ${MIN_PLAYERS} players if everyone in the room is ready.`,
            )
          : null}
      </p>
      <button className="btn primary big" onClick={create} disabled={busy}>
        {busy
          ? t('กำลังสร้าง…', 'Creating…')
          : t(`สร้างห้อง ${players} คน`, `Create ${players === 8 ? 'an' : 'a'} ${players}-player room`)}
      </button>
      <div className="card-extra">
        {failed && (
          <p className="notice small" role="alert">
            {failed === 'disabled'
              ? t('ปิดบริการห้องออนไลน์ชั่วคราว', 'Online rooms are unavailable.')
              : failed === 'network'
                ? t(
                    'ติดต่อ server ไม่ได้ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง',
                    'Could not reach the server. Check your connection and try again.',
                  )
                : t('สร้างห้องไม่ได้ ลองอีกครั้ง', "Couldn't create the room. Try again.")}
          </p>
        )}
        <OnlineNotice />
        <form
          className="join-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (isRoomCode(clean)) {
              seatKey(clean);
              navigate(`/multi/${clean}`);
            }
          }}
        >
          <label className="field">
            <span className="field-label">{t('หรือใส่รหัสห้องของเพื่อน', 'Or enter your friend’s room code')}</span>
            <input
              className="code-input mono"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 5))}
              placeholder="K7P2Q"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-label={t('รหัสห้อง', 'Room code')}
            />
          </label>
          <button className="btn" type="submit" disabled={!isRoomCode(clean)}>
            {t('เข้าห้อง', 'Join')}
          </button>
        </form>
      </div>
    </section>
  );
}
