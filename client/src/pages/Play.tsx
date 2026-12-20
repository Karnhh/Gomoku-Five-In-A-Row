// The play page (/play): a two-player game on one device (clock, undo, advice),
// the online lobby for two-player rooms, and the way to the 3–8 player mode.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { boardFromMoves, cellLabel, isFull, isValidMove, winningLine } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import OnlineLobby from '../components/OnlineLobby.tsx';
import { HintBox, useAdvice } from '../components/Advice.tsx';
import { Modes } from '../components/Studio.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { analyzeLink } from '../data/positions.ts';
import { useLang } from '../i18n.tsx';
import { useGameExit } from '../useGameExit.tsx';
import { EngineClient, MAX_DEPTH } from '../ai-worker/client.ts';
import { BOT_DIFFICULTIES, chooseBotMove } from '../ai-worker/botDifficulty.ts';
import type { BotDifficulty } from '../ai-worker/botDifficulty.ts';

/** Who plays black: player 1, player 2, or a coin toss. */
type First = 'p1' | 'p2' | 'random';
/** Choices made before the game. */
interface Settings {
  first: First;
  difficulty: BotDifficulty;
  /** thinking time per player in minutes; 0 = no clock */
  minutes: number;
  /** tap twice to place a stone */
  confirm: boolean;
  /** show the engine's suggestion for the side to move */
  hint: boolean;
  /** the advisor's thinking time in ms */
  hintMs: number;
}

/** How a game ended. */
interface Result {
  /** 0 = draw */
  winner: Player | 0;
  reason: 'five' | 'time' | 'resign' | 'draw';
  /** the winning stones, for highlighting */
  line?: number[];
}

/** A game in progress or just finished. */
interface Game {
  bot: boolean;
  /** which player (0 or 1) holds black */
  blackIs: 0 | 1;
  /** cells in the order played */
  moves: number[];
  /** ms left for [black, white] */
  clock: [number, number];
  result: Result | null;
}

/** Index of the human's most recent move, or -1 if they haven't moved yet. */
function lastHumanMove(game: Game): number {
  const last = game.moves.length - 1;
  return last % 2 === game.blackIs ? last : last - 1;
}

/** A clock reading as m:ss, rounded up so 0:00 only shows when the time is really gone. */
const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** The play page: a local two-player game, or the lobbies for online play. */
export default function Play() {
  const fitBoard = useBoardFit();
  const { t } = useLang();
  const [params] = useSearchParams();
  const online = ONLINE_ENABLED && params.has('online');
  const bot = !online && params.has('bot');
  const [settings, setSettings] = useState<Settings>({
    first: 'random',
    difficulty: 'medium',
    minutes: 5,
    confirm: true,
    hint: false,
    hintMs: 1000,
  });
  const [game, setGame] = useState<Game | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const lastTick = useRef(0);

  const board = useMemo(() => boardFromMoves(game?.moves ?? []), [game?.moves]);
  const turn: Player = game && game.moves.length % 2 === 1 ? 2 : 1;
  const timed = settings.minutes > 0;
  const running = !!game && !game.result;
  const { requestExit, exitDialog } = useGameExit(running && game.moves.length > 0);

  // chess clock: only the side to move loses time
  useEffect(() => {
    if (!running || !timed) return;
    lastTick.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - lastTick.current;
      lastTick.current = now;
      setGame((g) => {
        if (!g || g.result) return g;
        const side = g.moves.length % 2; // 0 black, 1 white
        const clock: [number, number] = [g.clock[0], g.clock[1]];
        clock[side] = Math.max(0, clock[side] - dt);
        const result: Result | null = clock[side] <= 0 ? { winner: side === 0 ? 2 : 1, reason: 'time' } : null;
        return { ...g, clock, result };
      });
    }, 200);
    return () => clearInterval(id);
  }, [running, timed, turn]);

  const botTurn = !!game?.bot && (turn === 1 ? game.blackIs : 1 - game.blackIs) === 1;
  // optional advice is for the human on their turn in bot games
  const { hint, hintMs, difficulty } = settings;
  const advice = useAdvice(board, turn, running && hint && !botTurn, hintMs);
  const difficultyNames: Record<BotDifficulty, string> = {
    veryEasy: t('ง่ายมาก', 'Very easy'),
    easy: t('ง่าย', 'Easy'),
    medium: t('กลาง', 'Medium'),
    hard: t('ยาก', 'Hard'),
    veryHard: t('ยากมาก', 'Very hard'),
  };

  function start() {
    const blackIs: 0 | 1 = settings.first === 'p1' ? 0 : settings.first === 'p2' ? 1 : Math.random() < 0.5 ? 0 : 1;
    const ms = settings.minutes * 60_000;
    setGame({ bot: game?.bot ?? bot, blackIs, moves: [], clock: [ms, ms], result: null });
    setPending(null);
    // the settings page may have been scrolled down to this button: the game starts at the top
    window.scrollTo({ top: 0 });
  }

  function place(cell: number, expectedMoves?: number[]) {
    setPending(null);
    setGame((g) => {
      if (!g || g.result || (expectedMoves && g.moves !== expectedMoves)) return g;
      const b = boardFromMoves(g.moves);
      if (!isValidMove(b, cell)) return g;
      const mover: Player = g.moves.length % 2 === 0 ? 1 : 2;
      b[cell] = mover;
      const line = winningLine(b, cell);
      const result: Result | null = line
        ? { winner: mover, reason: 'five', line }
        : isFull(b)
          ? { winner: 0, reason: 'draw' }
          : null;
      return { ...g, moves: [...g.moves, cell], result };
    });
  }

  const moves = game?.moves;
  useEffect(() => {
    if (!running || !botTurn || !moves) return;
    const engine = new EngineClient();
    let active = true;
    void engine.run(board, turn, { timeMs: 1000, maxDepth: MAX_DEPTH }).then((result) => {
      if (!active) return;
      const cell = chooseBotMove(result.moves, difficulty);
      if (cell !== null) place(cell, moves);
    });
    return () => {
      active = false;
      engine.cancel();
    };
  }, [board, turn, running, botTurn, moves, difficulty]);

  // stable references, so the board is not redrawn on every clock tick
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const onTap = useCallback((cell: number) => tapRef.current(cell), []);
  const pendingStone = useMemo(
    () => (pending !== null && running ? { cell: pending, color: turn } : null),
    [pending, running, turn],
  );

  function tap(cell: number) {
    if (!running || botTurn) return;
    if (!settings.confirm || pending === cell) place(cell);
    else setPending(cell);
  }

  function undo() {
    setPending(null);
    setGame((g) => {
      if (!g || g.moves.length === 0) return g;
      if (g.result && g.result.reason !== 'five' && g.result.reason !== 'draw') return g;
      const index = g.bot ? lastHumanMove(g) : g.moves.length - 1;
      return index < 0 ? g : { ...g, moves: g.moves.slice(0, index), result: null };
    });
  }

  function resign() {
    setPending(null);
    setGame((g) => {
      if (!g || g.result) return g;
      const winner = g.bot ? (g.blackIs === 1 ? 1 : 2) : g.moves.length % 2 === 0 ? 2 : 1;
      return { ...g, result: { winner, reason: 'resign' } };
    });
  }

  // ---------- setup screen ----------
  if (!game) {
    const firstOptions: [First, string][] = [
      ['p1', bot ? t('คุณเดินก่อน', 'You first') : t('ผู้เล่น 1 เดินก่อน', 'Player 1 first')],
      ['p2', bot ? t('บอทเดินก่อน', 'Bot first') : t('ผู้เล่น 2 เดินก่อน', 'Player 2 first')],
      ['random', t('สุ่ม', 'Random')],
    ];
    return (
      <main className="page play-setup">
        <h1>{t('เริ่มเกมใหม่', 'New game')}</h1>
        <Modes mode={online ? 'online' : bot ? 'bot' : 'local'} />
        {online ? (
          <OnlineLobby />
        ) : (
          <section className="card setup-card">
            <h2>{bot ? t('เล่นกับบอท', 'Play against bot') : t('เล่นบนเครื่องนี้', 'Pass and play')}</h2>
            <p className="muted">
              {bot
                ? t(
                    'เล่นกับบอทที่ใช้ระบบแนะนำตา ใครเรียงได้ 5 ตัวก่อนชนะ',
                    'Play against the move-advice engine. First to five in a row wins.',
                  )
                : t('ผลัดกันวางหมาก ใครเรียงได้ 5 ตัวก่อนชนะ', 'Take turns on this device. First to five in a row wins.')}
            </p>
            {bot && (
              <div className="field">
                <span className="field-label" id="bot-difficulty">
                  {t('ระดับความยาก', 'Difficulty')}
                </span>
                <div className="seg" role="group" aria-labelledby="bot-difficulty">
                  {BOT_DIFFICULTIES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={difficulty === level}
                      onClick={() => setSettings((s) => ({ ...s, difficulty: level }))}
                    >
                      {difficultyNames[level]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <details>
              <summary>
                {t('ตั้งค่าเกม', 'Game settings')} ·{' '}
                {settings.minutes
                  ? t('คนละ ' + settings.minutes + ' นาที', settings.minutes + ' min each')
                  : t('ไม่จับเวลา', 'Untimed')}
              </summary>
              <div className="field">
                <span className="field-label" id="first-player">
                  {t('ใครเดินก่อน (ถือหมากดำ)', 'Who moves first (plays black)')}
                </span>
                <div className="seg" role="group" aria-labelledby="first-player">
                  {firstOptions.map(([v, label]) => (
                    <button
                      key={v}
                      aria-pressed={settings.first === v}
                      onClick={() => setSettings((s) => ({ ...s, first: v }))}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="field-label" id="game-time">
                  {t('เวลาคิดรวมของแต่ละคน', 'Total thinking time per player')}
                </span>
                <div className="seg" role="group" aria-labelledby="game-time">
                  {[0, 3, 5, 10].map((m) => (
                    <button
                      key={m}
                      aria-pressed={settings.minutes === m}
                      onClick={() => setSettings((s) => ({ ...s, minutes: m }))}
                    >
                      {m === 0 ? t('ไม่จับเวลา', 'No clock') : t(`${m} นาที`, `${m} min`)}
                    </button>
                  ))}
                </div>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={settings.hint}
                  onChange={(e) => setSettings((s) => ({ ...s, hint: e.target.checked }))}
                />
                <span>
                  {t('แสดงคำแนะนำตาต่อไป (เปิดหรือปิดระหว่างเล่นได้)', 'Show next-move advice (can be switched during play)')}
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
            <button className="btn primary big" onClick={start}>
              {t('เริ่มเกม', 'Start game')}
            </button>
          </section>
        )}
      </main>
    );
  }

  // ---------- game screen ----------
  const names = game.bot ? [t('คุณ', 'You'), t('บอท', 'Bot')] : [t('ผู้เล่น 1', 'Player 1'), t('ผู้เล่น 2', 'Player 2')];
  const nameOf = (color: Player) => names[color === 1 ? game.blackIs : 1 - game.blackIs];
  const colorName = (color: Player) => (color === 1 ? t('ดำ', 'Black') : t('ขาว', 'White'));
  const res = game.result;

  const canUndo =
    (game.bot ? lastHumanMove(game) >= 0 : game.moves.length > 0) &&
    (!res || res.reason === 'five' || res.reason === 'draw');

  let status: string;
  if (!res) {
    status =
      pending !== null
        ? t(`แตะ ${cellLabel(pending)} อีกครั้งเพื่อยืนยัน`, `Tap ${cellLabel(pending)} again to confirm`)
        : botTurn
          ? t('บอทกำลังคิด…', 'Bot is thinking…')
          : game.bot
            ? t(`ตาของคุณ (${colorName(turn)})`, `Your move (${colorName(turn)})`)
            : t(`ตาของ${nameOf(turn)} (${colorName(turn)})`, `${nameOf(turn)} to move (${colorName(turn)})`);
  } else if (res.winner === 0) {
    status = t('เสมอ กระดานเต็ม', 'Draw: the board is full');
  } else {
    const why = {
      five: t('เรียงครบ 5 ตัว', 'five in a row'),
      time: t('อีกฝ่ายหมดเวลา', 'opponent ran out of time'),
      resign: t('อีกฝ่ายยอมแพ้', 'opponent resigned'),
      draw: '',
    }[res.reason];
    status = t(
      `${nameOf(res.winner)} (${colorName(res.winner)}) ชนะ · ${why}`,
      `${nameOf(res.winner)} (${colorName(res.winner)}) ${game.bot && res.winner === (game.blackIs === 0 ? 1 : 2) ? 'win' : 'wins'} · ${why}`,
    );
  }

  const playerCard = (color: Player) => (
    <div className={`player ${!res && turn === color ? 'active' : ''} ${res && res.winner === color ? 'winner' : ''}`}>
      <span className={`chip-stone ${color === 1 ? 'black' : 'white'}`} />
      <div className="player-info">
        <b>{nameOf(color)}</b>
        <span className="muted small">
          {colorName(color)}
          {game.bot && (color === 1 ? game.blackIs : 1 - game.blackIs) === 1
            ? ` · ${difficultyNames[difficulty]}`
            : color === 1
              ? t(' · เดินก่อน', ' · moves first')
              : ''}
        </span>
      </div>
      {timed && (
        <span className={`clock mono ${game.clock[color - 1] < 30_000 ? 'low' : ''}`}>
          {fmt(game.clock[color - 1])}
        </span>
      )}
    </div>
  );

  return (
    <main className="page play-page" ref={fitBoard}>
      <div className="play-layout">
        <div className="play-board">
          <Board
            board={board}
            onPlay={running && !botTurn ? onTap : undefined}
            lastMove={game.moves[game.moves.length - 1] ?? null}
            winLine={res?.line}
            heat={advice.heat}
            pending={pendingStone}
            hoverColor={running && !botTurn ? turn : null}
            label={t('กระดานหมากห้าตัว', 'Five-in-a-row board')}
          />
        </div>
        <aside className="play-side">
          <div className="players">
            {playerCard(1)}
            {playerCard(2)}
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
            active={running && hint && !botTurn}
            note={
              game.bot
                ? t('ตัวเลขแสดงอันดับตาที่แนะนำสำหรับคุณ', 'Numbers rank the suggested moves for your turn.')
                : t(
                    'ตัวเลขบนกระดานคืออันดับ 1–5 ของตาที่น่าเดินสำหรับฝ่ายที่กำลังจะเดิน เป็นการประเมิน ไม่ใช่คำตอบที่พิสูจน์แล้ว ทั้งสองคนเห็นคำแนะนำเดียวกัน',
                    'Numbers on the board rank the top 5 moves for the side to move. It is an estimate, not a proven answer, and both players see the same advice.',
                  )
            }
          />
          <div className="play-actions">
            <button className="btn" onClick={undo} disabled={!canUndo}>
              {t('ย้อนตา', 'Undo')}
            </button>
            <button className="btn" onClick={resign} disabled={!!res}>
              {t('ยอมแพ้', 'Resign')}
            </button>
            <button className="btn primary" onClick={() => requestExit(start)}>
              {t('เกมใหม่', 'New game')}
            </button>
            <button
              className="btn"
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
          <div className="room-footer">
            <span className="muted small">
              {t(
                `เดินไปแล้ว ${game.moves.length} ตา`,
                `${game.moves.length} move${game.moves.length === 1 ? '' : 's'} played`,
              )}
            </span>
            {game.moves.length > 0 && (
              <Link className="btn sm" to={analyzeLink(board, turn)}>
                {t('วิเคราะห์ตำแหน่งนี้ →', 'Analyze this position →')}
              </Link>
            )}
          </div>
        </aside>
      </div>
      {exitDialog}
    </main>
  );
}
