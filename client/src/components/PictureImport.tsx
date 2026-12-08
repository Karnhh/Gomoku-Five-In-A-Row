// "Read a board from a picture": upload or paste a screenshot, or take a photo
// with the camera, watch the neuro-symbolic pipeline (pointing → geometry →
// rules → feedback), see the grid the model found drawn over the picture, and
// confirm the board. The picture can be read a second time, cut down to the
// board, and the two readings are compared.
import { useEffect, useRef, useState } from 'react';
import { gridToPicture } from '@gomoku/ai/neuro-symbolic';
import type { Attempt, BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import type { Player } from '@gomoku/shared/rules';
import Board from './Board.tsx';
import CameraCapture, { canUseLiveCamera } from './CameraCapture.tsx';
import { VisionError, cropToBoard, preparePicture, readBoardFromPicture, visionStatus } from '../vision/api.ts';
import type { Picture, VisionStatus } from '../vision/api.ts';
import { useLang } from '../i18n.tsx';

export interface ImportedBoard { board: number[]; toMove: Player; suspects: number[] }

/** The picture with the grid the model found, and the stones it pointed at, drawn over it. */
function PictureWithGrid({ picture, result, alt }: { picture: Picture; result: BoardFromPicture | null; alt: string }) {
  const corners = result?.reading.corners;
  const { width: W, height: H } = picture;
  let overlay = null;
  if (corners) {
    const at = gridToPicture(corners);
    const px = (col: number, row: number) => { const [y, x] = at(col, row); return [(x / 1000) * W, (y / 1000) * H]; };
    const [ax, ay] = px(0, 0), [bx, by] = px(1, 0);
    const r = Math.max(2, Math.hypot(bx - ax, by - ay) * 0.22);
    const suspects = new Set(result.suspects);
    overlay = (
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {Array.from({ length: 15 }, (_, i) => {
          const [x1, y1] = px(0, i), [x2, y2] = px(14, i), [x3, y3] = px(i, 0), [x4, y4] = px(i, 14);
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} />
              <line x1={x3} y1={y3} x2={x4} y2={y4} />
            </g>
          );
        })}
        {result.reading.stones.map((s) => {
          const x = (s.point[1] / 1000) * W, y = (s.point[0] / 1000) * H;
          return (
            <g key={s.cell}>
              {suspects.has(s.cell) && <circle className="ns-suspect" cx={x} cy={y} r={r * 2} />}
              <circle className={s.color === 1 ? 'ns-dot black' : 'ns-dot white'} cx={x} cy={y} r={r} />
            </g>
          );
        })}
      </svg>
    );
  }
  return (
    <div className="ns-shot">
      <img src={picture.image} alt={alt} />
      {overlay}
    </div>
  );
}

export default function PictureImport({ onUse }: { onUse: (b: ImportedBoard) => void }) {
  const { t } = useLang();
  const [status, setStatus] = useState<VisionStatus | null>(null);
  const [open, setOpen] = useState(false);
  /** the original file, kept to cut the board out of it at full resolution */
  const [source, setSource] = useState<Blob | null>(null);
  /** the picture shown and sent: the whole picture, or the board cut out of it */
  const [picture, setPicture] = useState<Picture | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [result, setResult] = useState<BoardFromPicture | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [camera, setCamera] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // where the live camera is not available, phones still open their camera app from this input
  const snapRef = useRef<HTMLInputElement>(null);

  function openCamera() {
    if (canUseLiveCamera()) setCamera(true);
    else snapRef.current?.click();
  }

  useEffect(() => { visionStatus().then(setStatus); }, []);

  async function take(file: Blob | null | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    setError('');
    setResult(null);
    setZoomed(false);
    try {
      setPicture(await preparePicture(file));
      setSource(file);
    } catch {
      setError(t('เปิดไฟล์รูปนี้ไม่ได้', 'This file could not be opened as a picture.'));
    }
  }

  // a screenshot can be pasted straight in (Ctrl/Cmd + V) while the panel is open
  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
      if (item) { e.preventDefault(); void take(item.getAsFile()); }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  async function send(image: string, previous: number[] | null) {
    setBusy(true);
    setError('');
    try {
      setResult(await readBoardFromPicture(image, previous));
    } catch (e) {
      const err = e as VisionError;
      setError(
        err.status === 0 ? t('ติดต่อ server ไม่ได้', 'Could not reach the server.')
          : err.status === 429 ? t('ทุกโมเดลถูกเรียกถี่เกินไปหรือโควตาหมด รอสักครู่แล้วลองใหม่', 'Every model is rate-limited or out of quota. Wait a moment and try again.')
            : err.status === 504 ? t('ใช้เวลานานเกินไป ลองใหม่อีกครั้ง', 'It took too long. Try again.')
              : err.status === 503 ? t('โมเดลไม่ว่างทุกตัว หรือ server ยังไม่ได้ตั้งค่าการอ่านรูป รอสักครู่แล้วลองใหม่', 'Every model is busy, or reading pictures is not set up on this server. Wait a moment and try again.')
                : t(`อ่านรูปไม่สำเร็จ (${err.message})`, `Reading failed (${err.message})`),
      );
    } finally {
      setBusy(false);
    }
  }

  function read() {
    if (!picture) return;
    setResult(null);
    void send(picture.image, null);
  }

  /** Read again from the board cut out of the original file; the new reading is compared with this one. */
  async function readZoomed() {
    const corners = result?.reading.corners;
    if (!source || !corners || !result?.board) return;
    const previous = result.board;
    try {
      const cut = await cropToBoard(source, corners);
      setPicture(cut);
      setZoomed(true);
      setResult(null);
      await send(cut.image, previous);
    } catch {
      setError(t('ตัดรูปไม่สำเร็จ', 'The picture could not be cut.'));
    }
  }

  if (status === null || status === 'off' || status === 'unreachable') return null;

  const gateName = (a: Attempt) => a.failedGate === 1
    ? t('ไม่ผ่านด่าน 1: รูปแบบคำตอบ', 'Failed gate 1: answer format')
    : a.failedGate === 2
      ? t('ไม่ผ่านด่าน 2: ตำแหน่งบนกระดาน', 'Failed gate 2: positions on the grid')
      : a.failedGate === 3
        ? t('ไม่ผ่านด่าน 3: ขัดกับกติกา', 'Failed gate 3: breaks the rules')
        : t('ผ่านครบ 3 ด่าน', 'Passed all 3 gates');

  const colorName = (c: Player) => (c === 1 ? t('ดำ', 'Black') : t('ขาว', 'White'));
  const stones = (b: number[], v: number) => b.filter((x) => x === v).length;

  return (
    <section className="card ns-card">
      <div className="ns-head">
        <div>
          <h2>{t('นำเข้ากระดานจากรูป', 'Import a board from a picture')} <span className="pill">Neuro-Symbolic</span></h2>
          <p className="muted small">
            {t(
              'แคปจอหรือถ่ายรูปกระดานหมากดำ-ขาว 15×15 โมเดลชี้ตำแหน่งมุมกระดานและหมากแต่ละเม็ด (ฝั่ง neural) แล้วเรขาคณิตและกติกาของเกมคำนวณและตรวจคำตอบ (ฝั่ง symbolic) ถ้าผิดจะส่งเหตุผลกลับให้ชี้ใหม่ แล้วคุณยืนยันกระดานก่อนให้ engine หาตาที่ดีที่สุด',
              'Take a screenshot or a photo of a 15×15 black-and-white board. A model points at the corners of the grid and at every stone (neural side); geometry and the rules of the game work out and check the board (symbolic side) and send back any problems; and you confirm the board before the engine looks for the best move.',
            )}
          </p>
        </div>
        <button className="btn" onClick={() => { setOpen(!open); setCamera(false); }} aria-expanded={open}>{open ? t('ซ่อน', 'Hide') : t('เปิด', 'Open')}</button>
      </div>

      {open && (
        <div className="ns-body">
          {status === 'mock' ? (
            <div className="callout note small">{t('โหมดจำลอง: server ใช้โมเดลจำลองที่ไม่ได้ดูรูปจริง ใช้สำหรับทดสอบขั้นตอนเท่านั้น', 'Mock mode: the server uses a stand-in model that does not look at the picture. For trying the steps only.')}</div>
          ) : (
            <p className="muted small">{t(
              'รูปจะถูกส่งไปให้ Google Gemini อ่าน เว็บนี้ไม่เก็บรูป แต่ผู้ให้บริการอาจนำไปปรับปรุงบริการและให้คนตรวจดูได้ จึงไม่ควรส่งรูปที่มีข้อมูลส่วนตัว',
              'The picture is sent to Google Gemini to be read. This site does not keep it, but the provider may use it to improve its service and people may review it, so do not send pictures with personal information.',
            )}</p>
          )}
          {camera ? (
            <CameraCapture onPhoto={(photo) => { setCamera(false); void take(photo); }} onClose={() => setCamera(false)} />
          ) : (
            <div
              className="ns-drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); void take(e.dataTransfer.files?.[0]); }}
            >
              {picture ? <PictureWithGrid picture={picture} result={result} alt={t('รูปที่เลือก', 'The chosen picture')} /> : (
                <p className="muted">{t('ลากรูปมาวาง วางจากคลิปบอร์ด (Ctrl/Cmd + V) กดเลือกรูป หรือเปิดกล้องถ่าย', 'Drop a picture here, paste one (Ctrl/Cmd + V), choose one, or take a photo with the camera')}</p>
              )}
            </div>
          )}
          {result?.reading.corners && !camera && (
            <p className="muted small">
              {t(
                'เส้นสีฟ้าคือตารางที่คำนวณจากมุมทั้งสี่ที่โมเดลชี้ จุดเล็กคือตำแหน่งหมากที่โมเดลชี้ ถ้าเส้นไม่ทับเส้นของกระดานจริง แปลว่าโมเดลชี้มุมผิด',
                'The blue lines are the grid worked out from the four corners the model pointed at; the small dots are where it pointed at stones. If the lines do not sit on the real board\'s lines, the corners are wrong.',
              )}
            </p>
          )}
          <div className="widget-controls">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
            <input ref={snapRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
            <button className="btn" onClick={() => { setCamera(false); fileRef.current?.click(); }} disabled={busy}>{t('เลือกรูป', 'Choose a picture')}</button>
            {!camera && (
              <button className="btn" onClick={openCamera} disabled={busy}>{picture ? t('ถ่ายใหม่ด้วยกล้อง', 'Take another photo') : t('เปิดกล้อง', 'Open the camera')}</button>
            )}
            <button className="btn primary" onClick={read} disabled={!picture || busy || camera}>{busy ? t('กำลังอ่าน…', 'Reading…') : t('อ่านกระดาน', 'Read the board')}</button>
            {busy && <span className="muted small">{t('กำลังให้โมเดลอ่านรูป อาจใช้เวลา 5–40 วินาที', 'The model is reading the picture; this can take 5–40 seconds.')}</span>}
          </div>
          {error && <p className="notice small">{error}</p>}

          {result && (
            <div className="ns-result">
              <div className="ns-reading">
                <b>{zoomed ? t('อ่านรูปที่ตัดเฉพาะกระดาน', 'Reading the picture cut down to the board') : t('อ่านรูป', 'Reading the picture')}</b>
                <ol className="ns-attempts">
                  {result.reading.attempts.map((a, i) => (
                    <li key={i} className={a.failedGate ? 'fail' : 'pass'}>
                      <span className="ns-gate">{t(`ครั้งที่ ${i + 1}`, `Try ${i + 1}`)} · {gateName(a)}</span>
                      {a.model && <span className="muted small">{t('โมเดลที่ตอบ', 'Answered by')}: <code>{a.model}</code></span>}
                      {a.errors.length > 0 && <ul className="ns-errors">{a.errors.map((e, j) => <li key={j}>{e}</li>)}</ul>}
                      {a.feedback && <span className="muted small">{t('→ ส่งเหตุผลกลับให้โมเดลชี้ใหม่', '→ the reasons were sent back for another try')}</span>}
                      <details><summary className="muted small">{t('คำตอบดิบของโมเดล', 'Raw model answer')}</summary><pre className="code small">{a.raw}</pre></details>
                    </li>
                  ))}
                </ol>
                {!result.board && <p className="notice small">{t(`อ่านไม่สำเร็จภายใน ${result.reading.attempts.length} ครั้ง`, `No valid reading after ${result.reading.attempts.length} tries`)}</p>}
              </div>

              {result.board ? (
                <div className="ns-final">
                  <div className="ns-final-board">
                    <Board board={result.board} marks={result.suspects.map((cell) => ({ cell, kind: 'suspect' }))} coords label={t('กระดานที่อ่านได้', 'The board as read')} />
                  </div>
                  <div className="ns-final-info">
                    <p>
                      <b>{t('อ่านได้', 'Read')}</b>: {t(`ดำ ${stones(result.board, 1)} ขาว ${stones(result.board, 2)}`, `${stones(result.board, 1)} black, ${stones(result.board, 2)} white`)}
                      {' · '}
                      {result.winner
                        ? t(`${colorName(result.winner)}เรียงครบห้าแล้ว`, `${colorName(result.winner)} already has five`)
                        : t(`ตาของ${colorName(result.toMove as Player)}`, `${colorName(result.toMove as Player)} to move`)}
                    </p>
                    {result.disagreements !== null && (
                      <p className="small">
                        {t('เทียบกับการอ่านรูปเต็ม:', 'Compared with the reading of the whole picture:')}{' '}
                        {result.disagreements === 0
                          ? t('ตรงกันทุกจุด', 'they agree on every point')
                          : t(`ไม่ตรงกัน ${result.disagreements} จุด`, `they disagree on ${result.disagreements} points`)}
                      </p>
                    )}
                    {result.suspects.length > 0 && (
                      <div className="callout small">
                        {t(
                          `มี ${result.suspects.length} จุดที่ควรตรวจ (วงสีส้ม): หมากที่อยู่ห่างจุดตัดมากกว่าปกติ หรือจุดที่ต่างจากการอ่านรอบก่อน หลังกด "ใช้กระดานนี้" แตะแก้บนกระดานได้`,
                          `${result.suspects.length} points to check (orange rings): stones further from their intersection than usual, or points that differ from the earlier reading. After "Use this board" you can fix them on the board.`,
                        )}
                      </div>
                    )}
                    <p className="muted small">
                      {t(
                        'ด่านตรวจจับได้เฉพาะคำตอบที่เป็นไปไม่ได้ ถ้าโมเดลชี้หมากผิดจุดแต่ยังถูกกติกา ระบบตรวจไม่ได้ จึงต้องให้คุณดูเทียบกับรูปก่อนใช้',
                        'The checks only catch answers that cannot be real. A stone placed on the wrong point that still gives a legal position slips through, so compare with the picture before using it.',
                      )}
                    </p>
                    <div className="widget-controls">
                      <button
                        className="btn primary"
                        onClick={() => onUse({ board: result.board as number[], toMove: (result.toMove ?? 1) as Player, suspects: result.suspects })}
                      >
                        {t('ใช้กระดานนี้', 'Use this board')}
                      </button>
                      {!zoomed && result.reading.corners && source && (
                        <button className="btn" onClick={() => void readZoomed()} disabled={busy}>{t('อ่านซ้ำโดยซูมเข้ากระดาน', 'Read again, zoomed on the board')}</button>
                      )}
                    </div>
                    {!zoomed && result.reading.corners && source && (
                      <p className="muted small">{t('ตัดเฉพาะกระดานจากรูปเดิมแล้วให้โมเดลอ่านอีกครั้ง (เรียกโมเดลเพิ่ม) จุดที่สองรอบไม่ตรงกันจะถูกวงไว้ให้ตรวจ', 'Cuts the board out of the original picture and has the model read it once more (one more model call); points where the two readings differ are ringed for you to check.')}</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="notice">{t('อ่านกระดานจากรูปนี้ไม่สำเร็จ ลองรูปที่ชัดขึ้น หรือครอบเฉพาะกระดาน', 'The board could not be read from this picture. Try a clearer one, or crop it to the board.')}</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
