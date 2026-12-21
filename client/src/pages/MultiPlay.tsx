// The 3–8 player page (/multi): the same 15×15 board, one color per player,
// turns in order 1, 2, …, n, and the first five in a row wins. Played on one
// device here, or across devices through an online room (MultiRoom.tsx). The
// next-move helper is the paranoid α–β search (ai/game-playing/multi.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cellLabel } from '@gomoku/shared/rules';
import { MAX_PLAYERS, MIN_PLAYERS, boardFromSeats } from '@gomoku/shared/multi';
import Board from '../components/Board.tsx';
import { HintBox } from '../components/HintBox.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import { MultiClockOptions } from '../components/MultiClockOptions.tsx';
import { Clock } from '../components/Clock.tsx';
import { Modes } from '../components/Studio.tsx';
import { GameSettings } from '../components/GameSettings.tsx';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import { useBoardFit } from '../components/useBoardFit.ts';
import { STONE_NAMES, stoneClass } from '../data/stones.ts';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { useLang } from '../i18n.tsx';
import { useGameExit } from '../useGameExit.tsx';

import MultiLobby from '../online/MultiLobby.tsx';
import {
  canUndoMultiplayerMove,
  expireMultiplayerTurn,
  multiplayerClock,
  placeMultiplayerMove,
  startMultiplayerGame,
  undoMultiplayerMove,
} from '../local/multiplayerGame.ts';
import type { MultiplayerGame } from '../local/multiplayerGame.ts';
import { useGameClock } from '../local/useGameClock.ts';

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
  const [game, setGame] = useState<MultiplayerGame | null>(null);
  const [pending, setPending] = useState<number | null>(null);

  const n = game?.players ?? settings.players;
  const board = useMemo(() => boardFromSeats(game?.moves ?? [], game?.by ?? []), [game?.moves, game?.by]);
  const turn = game?.turn ?? 1;
  const running = !!game && !game.result;
  const { requestExit, exitDialog } = useGameExit(running && game.moves.length > 0);
  const { hint, hintMs } = settings;
  const advice = useAdvice(board, turn, running && hint, hintMs, n, game?.out);
  const tick = useCallback((time: number) => {
    setGame((g) => (g ? expireMultiplayerTurn(g, time) : g));
  }, []);
  const now = useGameClock(running && !!game.clock, tick);
  const clock = game ? multiplayerClock(game, now) : null;
  useEffect(() => setPending(null), [turn, running]);

  const colorName = (p: number) => t(STONE_NAMES[p][0], STONE_NAMES[p][1]);
  const playerName = (p: number) => t(`ผู้เล่น ${p}`, `Player ${p}`);

  function start() {
    setGame(startMultiplayerGame(settings.players, settings.minutes, performance.now()));
    setPending(null);
    window.scrollTo({ top: 0 });
  }

  function place(cell: number) {
    setPending(null);
    const time = performance.now();
    setGame((g) => (g ? placeMultiplayerMove(g, cell, turn, time) : g));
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
    setGame((g) => (g ? undoMultiplayerMove(g, time) : g));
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
            <SlidingChoices className="player-count-options" role="group" aria-labelledby="player-count">
              {COUNTS.map((k) => (
                <button
                  key={k}
                  aria-pressed={settings.players === k}
                  onClick={() => setSettings((s) => ({ ...s, players: k }))}
                >
                  {k}
                </button>
              ))}
            </SlidingChoices>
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
              <GameSettings>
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
              </GameSettings>
            </div>
          </section>
          {ONLINE_ENABLED && <MultiLobby players={settings.players} minutes={settings.minutes} />}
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
                {clock && <Clock ms={clock[p]} />}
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
            <button className="btn" onClick={undo} disabled={!canUndoMultiplayerMove(game)}>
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
