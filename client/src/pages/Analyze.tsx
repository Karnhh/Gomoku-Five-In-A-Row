// The analysis page (/analyze): set up or import a position, and see the engine's
// suggestions, heatmap and the top of its game tree. A position can come in the URL
// (?b=H8.I9&w=G8&t=1), which is how the pattern library opens its examples.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { boardFromLabels, cellLabel, emptyBoard, findWinner, isFull, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import Board from '../components/Board.tsx';
import PictureImport from '../components/PictureImport.tsx';
import { ResultSkeleton } from '../components/Skeleton.tsx';
import type { ImportedBoard } from '../components/PictureImport.tsx';
import { boardToRows } from '@gomoku/ai/neuro-symbolic';
import type { Ghost, HeatCell } from '../components/Board.tsx';
import SubTreeView, { fmtScore } from '../components/SubTreeView.tsx';
import { EngineClient, MAX_DEPTH, THINK_TIMES } from '../ai-worker/client.ts';
import { WIN, WIN_THRESHOLD, buildTree } from '@gomoku/ai/game-playing';
import type { SearchResult } from '@gomoku/ai/game-playing';
import { SAMPLE } from '../data/positions.ts';
import { useLang } from '../i18n.tsx';

/** What a tap does while setting up: alternate colors, always black, always white, or erase. */
type Brush = 'auto' | 1 | 2 | 0;
/** A position on the analysis board, kept in the undo history. */
interface Snap {
  board: number[];
  turn: Player;
  /** the last stone placed, for the marker; null for a loaded position */
  last: number | null;
}

/** The sample position the page starts with. */
const sampleSnap = (): Snap => ({
  board: boardFromLabels(SAMPLE.blacks, SAMPLE.whites),
  turn: SAMPLE.turn,
  last: null,
});

/** The analysis page. */
export default function Analyze() {
  const { t, num } = useLang();
  const [params] = useSearchParams();

  // starts from an empty board, unless a position was passed in the link
  const [snap, setSnap] = useState<Snap>(() => {
    const b = params.get('b');
    const w = params.get('w');
    if (b === null && w === null) return { board: emptyBoard(), turn: 1, last: null };
    return { board: boardFromLabels(b ?? '', w ?? ''), turn: params.get('t') === '2' ? 2 : 1, last: null };
  });
  const [history, setHistory] = useState<Snap[]>([]);
  // 0 = advise both sides: every position gets a suggestion for whoever is to move
  const [me, setMe] = useState<Player | 0>(snap.turn);
  const [brush, setBrush] = useState<Brush>('auto');
  const [tab, setTab] = useState<'advisor' | 'tree' | 'photo'>('advisor');
  const [dropped, setDropped] = useState<File>();
  const [preview, setPreview] = useState<number[] | null>(null);
  const reviewing = tab === 'photo' && preview !== null;

  const [timeMs, setTimeMs] = useState(1000);
  const [showHeat, setShowHeat] = useState(true);
  const [width, setWidth] = useState(4);
  const [path, setPath] = useState<number[]>([]);
  const [res, setRes] = useState<SearchResult | null>(null);
  const [busy, setBusy] = useState(false);
  // The last answer stays on screen (dimmed) while the next search starts, so the panel keeps
  // its size from move to move instead of collapsing and growing again.
  const [lastRes, setLastRes] = useState<SearchResult | null>(null);
  if (res && res !== lastRes) setLastRes(res);
  const shown = res ?? (busy ? lastRes : null);
  const stale = !res && shown !== null;
  const [runId, setRunId] = useState(0);
  /** points a picture import marked for checking; each one clears once that point is edited */
  const [suspects, setSuspects] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const engine = useRef<EngineClient | null>(null);

  const { board, turn, last } = snap;
  const won = useMemo(() => findWinner(board), [board]);
  const over = !!won || isFull(board);
  const myTurn = !over && (me === 0 || turn === me);
  const empty = useMemo(() => board.every((c) => c === 0), [board]);

  // advisor: re-run the search in the worker whenever the position changes
  useEffect(() => {
    engine.current ??= new EngineClient();
    const eng = engine.current;
    eng.cancel();
    setRes(null);
    if (over || tab !== 'advisor') {
      setBusy(false);
      return;
    }
    setBusy(true);
    setRunId((n) => n + 1);
    let alive = true;
    eng
      .run(board, turn, { timeMs, maxDepth: MAX_DEPTH }, (r) => {
        if (alive) setRes(r);
      })
      .then((r) => {
        if (alive) {
          if (r.depth > 0) setRes(r);
          setBusy(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [board, turn, timeMs, over, tab]);
  useEffect(() => () => engine.current?.cancel(), []);

  // the 2-ply tree is built on this thread, so only while its tab is open
  const tree = useMemo(
    () => (over || tab !== 'tree' ? null : buildTree(board, turn, width, 2)),
    [board, turn, width, over, tab],
  );
  useEffect(() => setPath([]), [board, turn, width]);

  const commit = (next: Snap) => {
    setHistory((h) => [...h, snap]);
    setSnap(next);
  };
  const importBoard = ({ board: b, toMove, suspects: s }: ImportedBoard) => {
    commit({ board: b, turn: toMove, last: null });
    setSuspects(s);
    setTab('advisor');
    setMe(toMove);
    setBrush(1);
  };
  const copyAsText = async () => {
    try {
      await navigator.clipboard.writeText(boardToRows(board).join('\n') + '\n');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  const place = (cell: number) => {
    if (board[cell] !== 0 || over) return;
    const b = [...board];
    b[cell] = turn;
    commit({ board: b, turn: other(turn), last: cell });
  };
  const play = place;
  const onCell = (cell: number) => {
    setSuspects((s) => (s.includes(cell) ? s.filter((c) => c !== cell) : s));
    if (brush === 'auto' && board[cell] === 0) {
      place(cell);
      return;
    }
    const b = [...board];
    if (brush === 'auto' || brush === 0) {
      if (b[cell] === 0) return;
      b[cell] = 0;
    } else {
      b[cell] = b[cell] === brush ? 0 : brush;
    }
    // after a free edit the side to move follows the stone count, as in a real
    // game: black moves first, so equal counts mean it is black's turn
    const blacks = b.filter((c) => c === 1).length;
    const whites = b.filter((c) => c === 2).length;
    commit({ board: b, turn: blacks <= whites ? 1 : 2, last: null });
  };
  const stop = () => {
    engine.current?.cancel();
    setBusy(false);
  };
  const playBest = () => {
    if (res && res.best >= 0) place(res.best);
  };
  const undo = () => {
    if (!history.length) return;
    setSnap(history[history.length - 1]);
    setHistory(history.slice(0, -1));
  };
  const followPath = () => {
    const b = [...board];
    let color = turn;
    for (const cell of path) {
      b[cell] = color;
      color = other(color);
    }
    commit({ board: b, turn: color, last: path[path.length - 1] ?? null });
  };

  const heat: HeatCell[] | undefined = useMemo(() => {
    if (!res || !myTurn || tab !== 'advisor' || !showHeat || res.moves.length === 0) return undefined;
    const scores = res.moves.map((m) => m.score);
    const hi = Math.max(...scores);
    const lo = Math.min(...scores);
    return res.moves.map((m, i) => ({ cell: m.cell, rank: i + 1, t: hi === lo ? 1 : (m.score - lo) / (hi - lo) }));
  }, [res, tab, showHeat, myTurn]);

  const ghosts: Ghost[] | undefined =
    tab === 'tree' && path.length
      ? path.map((cell, i) => ({ cell, color: i % 2 === 0 ? turn : other(turn), text: String(i + 1) }))
      : undefined;

  const colorName = (c: Player) => (c === 1 ? t('ดำ', 'Black') : t('ขาว', 'White'));
  const describe = (score: number) => {
    if (score >= WIN_THRESHOLD)
      return t(
        `${colorName(turn)}บังคับชนะได้ใน ${WIN - score} ตา (ภายในความลึกที่ค้น)`,
        `${colorName(turn)} can force a win in ${WIN - score} ${WIN - score === 1 ? 'ply' : 'plies'} (within the searched depth)`,
      );
    if (score <= -WIN_THRESHOLD)
      return t(
        `${colorName(turn)}กันไม่ทัน ภายใน ${WIN + score} ตา (เท่าที่ค้นเห็น)`,
        `${colorName(turn)} cannot hold within ${WIN + score} ${WIN + score === 1 ? 'ply' : 'plies'} (as far as the search sees)`,
      );
    // Ordinary scores swing with the parity of the search depth, so no verdict
    // such as "Black is better" is drawn from them: only forced results are named.
    return '';
  };

  return (
    <main className="page analyze-page">
      <h1>{t('วิเคราะห์กระดาน', 'Analyze board')}</h1>
      {suspects.length > 0 && (
        <div className="callout small">
          {t(
            `กระดานนี้มาจากรูป มี ${suspects.length} จุดที่ควรตรวจ (วงสีส้ม) เทียบกับรูปแล้วแตะแก้ เลือกสีหมากที่แถบ "จัดหมาก" จุดที่แตะแล้วจะหายไป`,
            `This board came from a picture. ${suspects.length} ${suspects.length === 1 ? 'point' : 'points'} should be checked (orange rings): compare with the picture and tap to fix, choosing the stone color under "Set up". A ring disappears once its point is tapped.`,
          )}
          <button className="btn sm" onClick={() => setSuspects([])}>
            {t('ตรวจครบแล้ว', 'All checked')}
          </button>
        </div>
      )}

      <div className="analyze-layout">
        <div
          className={reviewing ? 'workspace preview' : 'workspace'}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file?.type.startsWith('image/')) {
              setTab('photo');
              setDropped(file);
            }
          }}
        >
          <div className="board-tools top">
            <div className="field-inline">
              <span className="field-label">{t('แนะนำให้', 'Advice for')}</span>
              <div className="seg small" role="group" aria-label={t('แนะนำให้', 'Advice for')}>
                <button aria-pressed={me === 1} className={me === 1 ? 'on' : ''} onClick={() => setMe(1)}>
                  <span className="chip-stone sm black" /> {t('ดำ', 'Black')}
                </button>
                <button aria-pressed={me === 2} className={me === 2 ? 'on' : ''} onClick={() => setMe(2)}>
                  <span className="chip-stone sm white" /> {t('ขาว', 'White')}
                </button>
                <button aria-pressed={me === 0} className={me === 0 ? 'on' : ''} onClick={() => setMe(0)}>
                  {t('ทั้งสองฝ่าย', 'Both sides')}
                </button>
              </div>
            </div>
            <div className="field-inline">
              <span className="field-label">{t('จัดหมาก', 'Set up')}</span>
              <div className="seg small" role="group" aria-label={t('จัดหมาก', 'Set up')}>
                <button
                  aria-pressed={brush === 'auto'}
                  className={brush === 'auto' ? 'on' : ''}
                  onClick={() => setBrush('auto')}
                >
                  {t('สลับสี', 'Alternate')}
                </button>
                <button
                  aria-pressed={brush === 1}
                  className={brush === 1 ? 'on' : ''}
                  onClick={() => setBrush(1)}
                  aria-label={t('ดำ', 'Black')}
                >
                  <span className="chip-stone sm black" />
                </button>
                <button
                  aria-pressed={brush === 2}
                  className={brush === 2 ? 'on' : ''}
                  onClick={() => setBrush(2)}
                  aria-label={t('ขาว', 'White')}
                >
                  <span className="chip-stone sm white" />
                </button>
                <button aria-pressed={brush === 0} className={brush === 0 ? 'on' : ''} onClick={() => setBrush(0)}>
                  {t('ลบ', 'Erase')}
                </button>
              </div>
            </div>
          </div>
          <Board
            board={reviewing ? preview : board}
            onPlay={reviewing ? undefined : onCell}
            clickOccupied
            lastMove={reviewing ? null : last}
            winLine={reviewing ? undefined : won?.line}
            heat={heat}
            ghosts={ghosts}
            marks={reviewing ? undefined : suspects.map((cell) => ({ cell, kind: 'suspect' as const }))}
            hoverColor={brush === 'auto' ? turn : brush === 0 ? null : brush}
            label={t('กระดานวิเคราะห์', 'Analysis board')}
          />
          {reviewing && (
            <p role="status">
              {t('ตัวอย่างจากรูป · กด “ใช้กระดานนี้” เพื่อยืนยัน', 'Photo preview · Select “Use this board” to confirm')}
            </p>
          )}
          <div className="board-tools bottom">
            <div className="turn-row">
              <span className="turn-chip">
                <span className={`chip-stone sm ${turn === 1 ? 'black' : 'white'}`} />
                {t(`ตาของ${colorName(turn)}`, `${colorName(turn)} to move`)}
              </span>
              <button className="btn" onClick={() => commit({ board, turn: other(turn), last })} disabled={over}>
                {t('สลับฝ่ายเดิน', 'Swap turn')}
              </button>
              <button className="btn" onClick={undo} disabled={history.length === 0}>
                ↶ {t('ย้อน', 'Undo')}
              </button>
            </div>
            <details>
              <summary>{t('เครื่องมือกระดาน', 'Board tools')}</summary>
              <div className="edit-actions">
                {' '}
                <button
                  className="btn"
                  onClick={() => {
                    setSuspects([]);
                    commit({ board: emptyBoard(), turn: 1, last: null });
                  }}
                  disabled={empty}
                >
                  {t('ล้างกระดาน', 'Clear')}
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    setSuspects([]);
                    commit(sampleSnap());
                  }}
                >
                  {t('ตัวอย่าง', 'Sample')}
                </button>
                <button
                  className="btn"
                  onClick={copyAsText}
                  title={t(
                    'คัดลอกกระดานเป็นข้อความ 15 บรรทัด ใช้ทำไฟล์เฉลยของการทดลอง',
                    "Copy the board as 15 lines of text, for the experiment's answer files",
                  )}
                >
                  {copied ? t('คัดลอกแล้ว', 'Copied') : t('คัดลอกเป็นข้อความ', 'Copy as text')}
                </button>
              </div>
            </details>
          </div>
          <details className="help">
            <summary>{t('วิธีจัดหมาก', 'Editing tips')}</summary>
            <p className="muted small">
              {t(
                '"สลับสี" วางดำกับขาวสลับกันตามลำดับการเดินจริง คลิกหมากที่วางแล้วเพื่อลบ ถ้าอยากจัดกระดานเองแบบอิสระ ให้เลือกสีหมากหรือ "ลบ" แล้วระบบจะนับจำนวนหมากเพื่อดูว่าถึงตาใคร (ดำเดินก่อน) ถ้าไม่ตรง กด "สลับฝ่ายเดิน"',
                '"Alternate" places Black and White in turn, as in a real game. Click a stone to remove it. To set up a position freely, pick a color or "Erase"; the side to move is then worked out from the stone count (Black moves first). If that is wrong, press "Swap turn".',
              )}
            </p>
          </details>
        </div>

        <div className="analyze-side">
          <div className="seg tabs" role="group" aria-label={t('เครื่องมือวิเคราะห์', 'Analysis tools')}>
            <button
              aria-pressed={tab === 'advisor'}
              className={tab === 'advisor' ? 'on' : ''}
              onClick={() => setTab('advisor')}
            >
              {t('คำแนะนำ', 'Suggestions')}
            </button>
            <button aria-pressed={tab === 'tree'} className={tab === 'tree' ? 'on' : ''} onClick={() => setTab('tree')}>
              {t('ต้นไม้เกม', 'Game tree')}
            </button>
            <button
              aria-pressed={tab === 'photo'}
              className={tab === 'photo' ? 'on' : ''}
              onClick={() => setTab('photo')}
            >
              {t('อ่านรูป', 'Photo')}
            </button>
          </div>
          <PictureImport onUse={importBoard} open={tab === 'photo'} dropped={dropped} onPreview={setPreview} />
          {over && tab !== 'photo' && (
            <div className="callout">
              {won
                ? t(`${colorName(won.winner)}เรียงครบ 5 ตัวแล้ว`, `${colorName(won.winner)} already has five.`)
                : t('กระดานเต็มแล้ว', 'The board is full.')}{' '}
              {history.length
                ? t('กดย้อนตาหรือล้างกระดานเพื่อวิเคราะห์ต่อ', 'Undo or clear the board to keep analyzing.')
                : t(
                    'เปิด “เครื่องมือกระดาน” แล้วเลือกล้างกระดานเพื่อเริ่มใหม่',
                    'Open Board tools and clear the board to start again.',
                  )}
            </div>
          )}

          {!over && !myTurn && tab === 'advisor' && (
            <section className="card panel">
              <b>{t(`ตอนนี้เป็นตาของ${colorName(turn)} ไม่ใช่ตาคุณ`, `It is ${colorName(turn)}'s turn, not yours`)}</b>
              <p className="muted">
                {t(
                  `วางตาที่${colorName(turn)}เดินจริงลงบนกระดาน หรือให้ระบบเดินแทน${colorName(turn)}ด้วยตาที่แนะนำ`,
                  `Place ${colorName(turn)}'s actual move on the board, or let the engine play its suggested move for ${colorName(turn)}.`,
                )}
              </p>
              <div className="tree-actions">
                <button className="btn" onClick={playBest} disabled={!res}>
                  {res
                    ? t(
                        `ให้${colorName(turn)}เดินตาที่แนะนำ (${cellLabel(res.best)})`,
                        `Play ${colorName(turn)}'s suggested move (${cellLabel(res.best)})`,
                      )
                    : t('กำลังคิด…', 'Thinking…')}
                </button>
                <button className="btn" onClick={() => setMe(turn)}>
                  {t(`สลับไปเป็น${colorName(turn)}`, `Switch to ${colorName(turn)}`)}
                </button>
                <button className="btn" onClick={() => setMe(0)}>
                  {t('แนะนำทั้งสองฝ่าย', 'Advise both sides')}
                </button>
              </div>
            </section>
          )}

          {myTurn && tab === 'advisor' && (
            <section className="card panel advisor">
              {busy && !shown && <ResultSkeleton />}
              {shown && shown.moves.length > 0 && (
                <div className={`result-block ${stale ? 'stale' : ''}`} aria-busy={stale}>
                  <div className="best-row">
                    <div className="pick">
                      <span className="pick-title">
                        <i className={'chip-stone sm ' + (turn === 1 ? 'black' : 'white')} />
                        {t('ตาแนะนำสำหรับฝ่าย' + colorName(turn), 'Suggested for ' + colorName(turn))}
                      </span>
                      <strong className="best-move mono">{cellLabel(shown.best)}</strong>
                      <span className="evaluation">
                        {t('คะแนน', 'Score')} <b className="mono">{fmtScore(shown.score, t)}</b>
                      </span>
                    </div>
                    <div className="fuji" aria-hidden="true" />
                  </div>
                  {describe(shown.score) && <div className="best-desc">{describe(shown.score)}</div>}
                  <button className="btn primary start" onClick={playBest} disabled={stale}>
                    {t('วางหมากที่ ' + cellLabel(shown.best), 'Play ' + cellLabel(shown.best))}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              )}
              {(busy || res) && (
                <div className={`thinking ${busy ? '' : 'done'}`}>
                  <div className="progress" role="progressbar" hidden={!busy} aria-label={t('กำลังคิด', 'Thinking')}>
                    <i
                      key={runId}
                      style={{ animationDuration: `${timeMs}ms`, '--run': `${timeMs}ms` } as CSSProperties}
                    />
                  </div>
                  <span className="muted small">
                    {!busy && res
                      ? t(
                          `คิดเสร็จใน ${(res.timeMs / 1000).toFixed(1)} วินาที`,
                          `Done in ${(res.timeMs / 1000).toFixed(1)} s`,
                        )
                      : res
                        ? t(`กำลังคิด… ค้นเสร็จแล้วถึงชั้นที่ ${res.depth}`, `Thinking… depth ${res.depth} finished`)
                        : t('กำลังคิด…', 'Thinking…')}
                  </span>
                  <button
                    className="btn sm"
                    onClick={stop}
                    disabled={!res || !busy}
                    aria-hidden={!busy}
                    tabIndex={busy ? undefined : -1}
                  >
                    {t('หยุดคิด', 'Stop')}
                  </button>
                </div>
              )}

              <details className="options">
                <summary>
                  {t('ตั้งค่าคำแนะนำ', 'Suggestion settings')}
                  <span className="mono">{timeMs / 1000}s</span>
                </summary>
                <div className="panel-head">
                  <div className="field">
                    <span className="field-label">{t('เวลาคิด', 'Time limit')}</span>
                    <div className="seg small fill" role="group" aria-label={t('เวลาคิด', 'Time limit')}>
                      {THINK_TIMES.map((ms) => (
                        <button
                          key={ms}
                          aria-pressed={timeMs === ms}
                          className={timeMs === ms ? 'on' : ''}
                          onClick={() => setTimeMs(ms)}
                        >
                          {ms / 1000}s
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="check">
                    <input type="checkbox" checked={showHeat} onChange={(e) => setShowHeat(e.target.checked)} />
                    <span>{t('แสดงอันดับบนกระดาน', 'Show move rankings')}</span>
                  </label>
                </div>
              </details>
              {shown && shown.moves.length > 0 && (
                <>
                  <details>
                    <summary>{t('แนวเดินที่คาดไว้', 'Predicted lines')}</summary>
                    <p className="muted small">
                      {t(
                        'แตะแถวเพื่อเดินตาแรก ตาถัดไปเป็นการคาดการณ์ของ AI',
                        'Select a row to play its first move. The remaining moves are AI predictions.',
                      )}
                    </p>
                    <ol className="move-list">
                      {shown.moves.slice(0, 8).map((m, i) => (
                        <li key={m.cell}>
                          <button disabled={stale} onClick={() => play(m.cell)} title={t('เดินตานี้', 'Play this move')}>
                            <span className="rank">{i + 1}</span>
                            <b className="mono">{cellLabel(m.cell)}</b>
                            <span className="pv muted small mono">{m.pv.slice(1, 5).map(cellLabel).join(' ')}</span>
                            <span className="mono sc">{fmtScore(m.score, t)}</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </details>
                  <details>
                    <summary>{t('สถิติการค้นหา', 'Search statistics')}</summary>
                    <div className="meta-row muted small">
                      <span>
                        {t('ลึก', 'depth')} <b className="mono">{shown.depth}</b>
                      </span>
                      <span>
                        {t('ตำแหน่งที่ค้น', 'positions searched')} <b className="mono">{num(shown.nodes)}</b>
                      </span>
                      <span>
                        {t('ครั้งที่ตัดกิ่ง', 'α–β cutoffs')} <b className="mono">{num(shown.cutoffs)}</b>
                      </span>
                      <span>
                        <b className="mono">{Math.round(shown.timeMs)}</b> ms
                      </span>
                    </div>
                  </details>
                </>
              )}
              <p className="muted small estimate">
                {t(
                  'AI ประเมินจากตาที่ค้นได้ ผลจริงอาจต่างออกไป',
                  'The AI evaluates a limited set of moves. Actual play may differ.',
                )}
              </p>
            </section>
          )}

          {!over && tab === 'tree' && tree && (
            <section className="card panel">
              <div className="panel-head">
                <div className="field-inline">
                  <span className="field-label">{t('จำนวนตาที่พิจารณาต่อจุด', 'Moves per node')}</span>
                  <div className="seg small" role="group" aria-label={t('จำนวนตาที่พิจารณาต่อจุด', 'Moves per node')}>
                    {[3, 4, 5, 6].map((w) => (
                      <button
                        key={w}
                        aria-pressed={width === w}
                        className={width === w ? 'on' : ''}
                        onClick={() => setWidth(w)}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <SubTreeView tree={tree} selected={path} onSelect={setPath} />
              <div className="tree-legend muted small">
                <span>
                  <i className="lg max" /> MAX ({colorName(turn)})
                </span>
                <span>
                  <i className="lg min" /> MIN ({colorName(other(turn))})
                </span>
                <span>
                  <i className="lg leaf" /> Eval
                </span>
                <span>
                  <i className="lg cut" /> {t('ถูกตัด (ไม่ต้องประเมิน)', 'pruned (never evaluated)')}
                </span>
              </div>
              <div className="meta-row muted small">
                <span>
                  {t('ใบที่ประเมิน', 'leaves evaluated')} <b className="mono">{tree.evaluated}</b> / {tree.leaves}
                </span>
                <span>
                  {t('ถูกตัด', 'pruned')} <b className="mono">{tree.pruned}</b>
                </span>
                <span>
                  {t('ค่าที่ราก', 'root value')} <b className="mono">{fmtScore(tree.root.value ?? 0, t)}</b>
                </span>
              </div>
              <div className="tree-actions">
                {path.length === 0 ? (
                  <span className="muted small">
                    {t(
                      'เลือกจุดบนต้นไม้เพื่อดูแนวเดิน หรือใช้ปุ่มลูกศรแล้วกด Enter เพื่อเลือก',
                      'Choose a node to preview its moves, or use the arrow keys and press Enter.',
                    )}
                  </span>
                ) : (
                  <>
                    <span className="mono" role="status">
                      {path.map(cellLabel).join(' → ')}
                    </span>
                    <button className="btn primary" onClick={followPath}>
                      {t('เดินตามนี้แล้วขยายต่อ', 'Follow and expand')}
                    </button>
                    <button className="btn" onClick={() => setPath([])}>
                      {t('ยกเลิก', 'Clear')}
                    </button>
                  </>
                )}
              </div>
              <p className="muted small">
                {t(
                  'Tree นี้ลึก 2 ชั้น เลือกเฉพาะตาที่น่าสนใจที่สุด ค่าที่ใบมาจาก Eval ในมุมมองของฝ่ายที่กำลังจะเดิน แล้วส่งค่าขึ้นด้วย minimax เส้นหนาคือแนวที่ดีที่สุดของทั้งสองฝ่าย',
                  'The tree is 2 plies deep and keeps only the most promising moves. Leaf values come from Eval, from the mover’s point of view, and are backed up with minimax. The thick line is best play for both sides.',
                )}
              </p>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
