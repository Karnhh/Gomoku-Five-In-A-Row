// "Read a board from a picture": upload or paste a screenshot, or take a photo
// with the camera, watch the neuro-symbolic pipeline (reading → checks →
// feedback), then confirm the board.
import { useEffect, useRef, useState } from 'react';
import type { Attempt, BoardFromPicture, ReadOutcome } from '@gomoku/ai/neuro-symbolic';
import type { Player } from '@gomoku/shared/rules';
import Board from './Board.tsx';
import CameraCapture, { canUseLiveCamera } from './CameraCapture.tsx';
import { VisionError, preparePictures, readBoardFromPicture, visionStatus } from '../vision/api.ts';
import type { VisionStatus } from '../vision/api.ts';
import { useLang } from '../i18n.tsx';

export interface ImportedBoard { board: number[]; toMove: Player; suspects: number[] }

export default function PictureImport({ onUse }: { onUse: (b: ImportedBoard) => void }) {
  const { t } = useLang();
  const [status, setStatus] = useState<VisionStatus | null>(null);
  const [open, setOpen] = useState(false);
  const [pictures, setPictures] = useState<{ image: string; turned: string; preview: string } | null>(null);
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
    try {
      setPictures(await preparePictures(file));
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

  async function read() {
    if (!pictures) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await readBoardFromPicture(pictures.image, pictures.turned));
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

  if (status === null || status === 'off' || status === 'unreachable') return null;

  const gateName = (a: Attempt) => a.failedGate === 1
    ? t('ไม่ผ่านด่าน 1: รูปแบบคำตอบ', 'Failed gate 1: answer format')
    : a.failedGate === 2
      ? t('ไม่ผ่านด่าน 2: ขัดกับกติกา', 'Failed gate 2: breaks the rules')
      : t('ผ่านด่าน 1 และ 2', 'Passed gates 1 and 2');

  const attempts = (title: string, out: ReadOutcome) => (
    <div className="ns-reading">
      <b>{title}</b>
      <ol className="ns-attempts">
        {out.attempts.map((a, i) => (
          <li key={i} className={a.failedGate ? 'fail' : 'pass'}>
            <span className="ns-gate">{t(`ครั้งที่ ${i + 1}`, `Try ${i + 1}`)} · {gateName(a)}</span>
            {a.model && <span className="muted small">{t('โมเดลที่ตอบ', 'Answered by')}: <code>{a.model}</code></span>}
            {a.errors.length > 0 && <ul className="ns-errors">{a.errors.map((e, j) => <li key={j}>{e}</li>)}</ul>}
            {a.feedback && <span className="muted small">{t('→ ส่งเหตุผลกลับให้โมเดลอ่านใหม่', '→ the reasons were sent back for another try')}</span>}
            <details><summary className="muted small">{t('คำตอบดิบของโมเดล', 'Raw model answer')}</summary><pre className="code small">{a.raw}</pre></details>
          </li>
        ))}
      </ol>
      {!out.board && <p className="notice small">{t(`อ่านไม่สำเร็จภายใน ${out.attempts.length} ครั้ง`, `No valid reading after ${out.attempts.length} tries`)}</p>}
    </div>
  );

  const colorName = (c: Player) => (c === 1 ? t('ดำ', 'Black') : t('ขาว', 'White'));
  const stones = (b: number[], v: number) => b.filter((x) => x === v).length;

  return (
    <section className="card ns-card">
      <div className="ns-head">
        <div>
          <h2>{t('นำเข้ากระดานจากรูป', 'Import a board from a picture')} <span className="pill">Neuro-Symbolic</span></h2>
          <p className="muted small">
            {t(
              'แคปจอหรือถ่ายรูปกระดานหมากดำ-ขาว 15×15 แล้วให้โมเดลอ่าน (ฝั่ง neural) กติกาของเกมจะตรวจคำตอบ (ฝั่ง symbolic) ถ้าผิดจะส่งเหตุผลกลับให้อ่านใหม่ แล้วคุณยืนยันกระดานก่อนให้ engine หาตาที่ดีที่สุด',
              'Take a screenshot or a photo of a 15×15 black-and-white board. A model reads it (neural side), the rules of the game check its answer (symbolic side) and send back any problems, and you confirm the board before the engine looks for the best move.',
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
              {pictures ? <img src={pictures.preview} alt={t('รูปที่เลือก', 'The chosen picture')} /> : (
                <p className="muted">{t('ลากรูปมาวาง วางจากคลิปบอร์ด (Ctrl/Cmd + V) กดเลือกรูป หรือเปิดกล้องถ่าย', 'Drop a picture here, paste one (Ctrl/Cmd + V), choose one, or take a photo with the camera')}</p>
              )}
            </div>
          )}
          <div className="widget-controls">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
            <input ref={snapRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
            <button className="btn" onClick={() => { setCamera(false); fileRef.current?.click(); }} disabled={busy}>{t('เลือกรูป', 'Choose a picture')}</button>
            {!camera && (
              <button className="btn" onClick={openCamera} disabled={busy}>{pictures ? t('ถ่ายใหม่ด้วยกล้อง', 'Take another photo') : t('เปิดกล้อง', 'Open the camera')}</button>
            )}
            <button className="btn primary" onClick={read} disabled={!pictures || busy || camera}>{busy ? t('กำลังอ่าน…', 'Reading…') : t('อ่านกระดาน', 'Read the board')}</button>
            {busy && <span className="muted small">{t('โมเดลอ่านรูปสองรอบพร้อมกัน อาจใช้เวลา 10–40 วินาที', 'The model reads the picture twice at once; this can take 10–40 seconds.')}</span>}
          </div>
          {error && <p className="notice small">{error}</p>}

          {result && (
            <div className="ns-result">
              <div className="ns-readings">
                {attempts(t('อ่านรูปปกติ', 'Reading the picture'), result.main)}
                {result.check && attempts(t('อ่านรูปที่หมุน 90° (เพื่อเทียบ)', 'Reading the picture turned 90° (for comparison)'), result.check)}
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
                    <p className="small">
                      {t('ด่าน 3 เทียบสองรอบ:', 'Gate 3, comparing the two readings:')}{' '}
                      {result.disagreements === null
                        ? t('ไม่มีรอบที่สองให้เทียบ', 'no second reading to compare')
                        : result.disagreements === 0
                          ? t('ตรงกันทุกจุด', 'they agree on every point')
                          : t(`ไม่ตรงกัน ${result.disagreements} จุด`, `they disagree on ${result.disagreements} points`)}
                    </p>
                    {result.suspects.length > 0 && (
                      <div className="callout small">
                        {t(
                          `มี ${result.suspects.length} จุดที่ควรตรวจ (วงสีส้ม) ทั้งจุดที่สองรอบอ่านไม่ตรงกันและจุดที่โมเดลบอกว่าไม่แน่ใจ หลังกด "ใช้กระดานนี้" แตะแก้บนกระดานได้`,
                          `${result.suspects.length} points to check (orange rings): where the two readings disagree, or the model was unsure. After "Use this board" you can fix them on the board.`,
                        )}
                      </div>
                    )}
                    <p className="muted small">
                      {t(
                        'ด่านตรวจจับได้เฉพาะคำตอบที่เป็นไปไม่ได้ ถ้าโมเดลอ่านหมากผิดจุดแต่ยังถูกกติกา ระบบตรวจไม่ได้ จึงต้องให้คุณดูเทียบกับรูปก่อนใช้',
                        'The checks only catch readings that cannot be real. A stone read on the wrong point that still gives a legal position slips through, so compare with the picture before using it.',
                      )}
                    </p>
                    <button
                      className="btn primary"
                      onClick={() => onUse({ board: result.board as number[], toMove: (result.toMove ?? 1) as Player, suspects: result.suspects })}
                    >
                      {t('ใช้กระดานนี้', 'Use this board')}
                    </button>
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
