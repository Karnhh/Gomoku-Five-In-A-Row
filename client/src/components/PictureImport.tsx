// "Read a board from a picture": upload or paste a screenshot, or take a photo
// with the camera, watch the neuro-symbolic pipeline (pointing → geometry →
// rules → feedback), see the grid the model found drawn over the picture, and
// confirm the board. The picture can be read a second time, cut down to the
// board, and the two readings are compared.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gridToPicture } from '@gomoku/ai/neuro-symbolic';
import type { Attempt, BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import type { Player } from '@gomoku/shared/rules';
import Board from './Board.tsx';
import CameraCapture, { canUseLiveCamera } from './CameraCapture.tsx';
import { cropToBoard, preparePicture, readBoardFromPicture, visionStatus } from '../vision/api.ts';
import type { Picture, VisionStatus, VisionError } from '../vision/api.ts';
import { useLang } from '../i18n.tsx';

/** The board the person confirmed, handed to the analysis page. */
export interface ImportedBoard {
  board: number[];
  /** whose move it is, as worked out by the rules check */
  toMove: Player;
  /** points to keep marked for checking */
  suspects: number[];
}

/** The picture with the grid the model found, and the stones it pointed at, drawn over it. */
function PictureWithGrid({ picture, result, alt }: { picture: Picture; result: BoardFromPicture | null; alt: string }) {
  const corners = result?.reading.corners;
  const { width: W, height: H } = picture;
  let overlay = null;
  if (corners) {
    const at = gridToPicture(corners);
    const px = (col: number, row: number) => {
      const [y, x] = at(col, row);
      return [(x / 1000) * W, (y / 1000) * H];
    };
    const [ax, ay] = px(0, 0);
    const [bx, by] = px(1, 0);
    const r = Math.max(2, Math.hypot(bx - ax, by - ay) * 0.22);
    const suspects = new Set(result.suspects);
    overlay = (
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {Array.from({ length: 15 }, (_, i) => {
          const [x1, y1] = px(0, i);
          const [x2, y2] = px(14, i);
          const [x3, y3] = px(i, 0);
          const [x4, y4] = px(i, 14);
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} />
              <line x1={x3} y1={y3} x2={x4} y2={y4} />
            </g>
          );
        })}
        {result.reading.stones.map((s) => {
          const x = (s.point[1] / 1000) * W;
          const y = (s.point[0] / 1000) * H;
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

/** The import card on the analysis page. `onUse` receives the board once the person confirms it. */
export default function PictureImport({
  onUse,
  open,
  dropped,
  onPreview,
}: {
  open: boolean;
  dropped?: File;
  onPreview: (board: number[] | null) => void;
  onUse: (b: ImportedBoard) => void;
}) {
  const { t } = useLang();
  const [status, setStatus] = useState<VisionStatus | null>(null);

  /** the original file, kept to cut the board out of it at full resolution */
  const [source, setSource] = useState<Blob | null>(null);
  /** the picture shown and sent: the whole picture, or the board cut out of it */
  const [picture, setPicture] = useState<Picture | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [result, setResult] = useState<BoardFromPicture | null>(null);
  const resultMode = useRef<VisionStatus | null>(null);
  const [phase, setPhase] = useState<'idle' | 'preparing' | 'reading'>('idle');
  const busy = phase !== 'idle';
  const request = useRef<AbortController | null>(null);
  /** what went wrong, worded only when shown so it follows a language switch */
  const [error, setError] = useState<{
    kind: 'file' | 'network' | 'region' | 'quota' | 'timeout' | 'busy' | 'crop' | 'reread' | 'changed' | 'other';
  } | null>(null);
  const [camera, setCamera] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // where the live camera is not available, phones still open their camera app from this input
  const snapRef = useRef<HTMLInputElement>(null);

  function openCamera() {
    if (canUseLiveCamera()) setCamera(true);
    else snapRef.current?.click();
  }

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) {
      setStatus(null);
      setCamera(false);
      return;
    }
    const controller = new AbortController();
    setStatus(null);
    const timeout = window.setTimeout(() => controller.abort(), 10_000);
    let live = true;
    void visionStatus(controller.signal).then((s) => {
      clearTimeout(timeout);
      if (!live) return;
      // A sample or derived crop must never appear as a result of a different service.
      if (resultMode.current && resultMode.current !== s) {
        resultMode.current = null;
        setResult(null);
        setSource(null);
        setPicture(null);
        setZoomed(false);
      }
      setStatus(s);
    });
    return () => {
      live = false;
      clearTimeout(timeout);
      controller.abort();
      request.current?.abort();
    };
  }, [open, retry]);

  async function take(file: Blob | null | undefined) {
    if (busy || !file || !file.type.startsWith('image/')) return;
    setCamera(false);
    setPhase('preparing');
    setError(null);
    resultMode.current = null;
    setResult(null);
    setSource(null);
    setPicture(null);
    setZoomed(false);
    try {
      setPicture(await preparePicture(file));
      setSource(file);
    } catch {
      setError({ kind: 'file' });
    } finally {
      setPhase('idle');
    }
  }

  const reviewing = open && !camera && (status === 'mock' || status === 'gemini');
  useEffect(() => {
    onPreview(reviewing ? (result?.board ?? null) : null);
  }, [onPreview, reviewing, result]);
  useEffect(() => {
    if (dropped) void take(dropped);
    // A drop is consumed once, never replayed when a request completes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropped]);
  // a screenshot can be pasted straight in (Ctrl/Cmd + V) while the panel is open
  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
      if (item) {
        e.preventDefault();
        void take(item.getAsFile());
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  async function read(crop = false) {
    if (!open || camera || !picture || busy || request.current || (status !== 'mock' && status !== 'gemini')) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort('timeout'), 65_000);
    setError(null);
    let preparing = crop;
    try {
      let current = picture;
      let previous = null;
      if (crop) {
        if (!source || !result?.reading.corners || !result.board) return;
        setPhase('preparing');
        current = await cropToBoard(source, result.reading.corners);
        if (controller.signal.aborted) return;
        previous = result.board;
        preparing = false;
      }
      setPhase('reading');
      const next = await readBoardFromPicture(current.image, previous, status, controller.signal);
      if (controller.signal.aborted) return;
      if (crop) {
        if (!next.board) {
          setError({ kind: 'reread' });
          return;
        }
        setPicture(current);
        setZoomed(true);
      }
      resultMode.current = status;
      setResult(next);
    } catch (e) {
      if (controller.signal.aborted) return;
      const code = (e as VisionError).status;
      if (code === 409) setRetry((n) => n + 1);
      setError({
        kind: preparing
          ? 'crop'
          : code === 409
            ? 'changed'
            : code === 0
              ? 'network'
              : code === 451
                ? 'region'
                : code === 429
                  ? 'quota'
                  : code === 504
                    ? 'timeout'
                    : code === 503
                      ? 'busy'
                      : 'other',
      });
    } finally {
      clearTimeout(timeout);
      if (controller.signal.reason === 'timeout') setError({ kind: 'timeout' });
      request.current = null;
      setPhase('idle');
    }
  }

  if (!open) return null;
  if (status === null)
    return (
      <p className="muted" role="status">
        {t('กำลังตรวจบริการอ่านรูป…', 'Checking photo import…')}
      </p>
    );
  if (status === 'off' || status === 'unreachable' || status === 'restricted')
    return (
      <div className="callout">
        <p role="status">
          {status === 'off'
            ? t('ยังไม่เปิดบริการอ่านรูป คุณวางหมากเองได้', 'Photo import is off. You can still place stones manually.')
            : status === 'restricted'
              ? t(
                  'บริการอ่านรูปไม่พร้อมใช้ในพื้นที่นี้ คุณวางหมากเองได้',
                  'Photo import is unavailable in this region. You can still place stones manually.',
                )
              : t(
                  'ติดต่อบริการอ่านรูปไม่ได้ ลองอีกครั้งหรือวางหมากเอง',
                  'Photo import is unreachable. Try again or place stones manually.',
                )}
        </p>
        <button className="btn sm" onClick={() => setRetry((n) => n + 1)}>
          {t('ลองอีกครั้ง', 'Try again')}
        </button>
      </div>
    );
  const gateName = (a: Attempt) =>
    a.failedGate === 1
      ? t('ไม่ผ่านด่าน 1: รูปแบบคำตอบ', 'Failed gate 1: answer format')
      : a.failedGate === 2
        ? t('ไม่ผ่านด่าน 2: ตำแหน่งบนกระดาน', 'Failed gate 2: positions on the grid')
        : a.failedGate === 3
          ? t('ไม่ผ่านด่าน 3: ขัดกับกติกา', 'Failed gate 3: breaks the rules')
          : t('ผ่านครบ 3 ด่าน', 'Passed all 3 gates');

  const colorName = (c: Player) => (c === 1 ? t('ดำ', 'Black') : t('ขาว', 'White'));
  const stones = (b: number[], v: number) => b.filter((x) => x === v).length;

  const errorText = !error
    ? ''
    : {
        changed: t(
          'บริการอ่านรูปเปลี่ยนไป โปรดตรวจสอบผู้รับรูปก่อนกดอ่านอีกครั้ง',
          'The photo service changed. Check who will receive the picture before trying again.',
        ),
        file: t('เปิดไฟล์นี้เป็นรูปไม่ได้ ลองรูปอื่น', 'This file could not be opened as a picture. Try another one.'),
        network: t(
          'ติดต่อ server ไม่ได้ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง',
          'Could not reach the server. Check your connection and try again.',
        ),
        region: t(
          'การอ่านรูปยังเปิดให้ใช้ในภูมิภาคของคุณไม่ได้ เพราะเงื่อนไขของบริการโมเดลแบบไม่เสียค่าใช้จ่าย ตั้งกระดานเองในหน้านี้ได้ตามปกติ',
          'Reading pictures is not available in your region, because of the terms of the free model service. You can still set up the board by hand on this page.',
        ),
        quota: t(
          'ทุกโมเดลถูกเรียกถี่เกินไปหรือโควตาหมด รอสักครู่แล้วลองใหม่',
          'Every model is rate-limited or out of quota. Wait a moment and try again.',
        ),
        timeout: t('ใช้เวลานานเกินไป ลองใหม่อีกครั้ง', 'It took too long. Try again.'),
        busy: t(
          'โมเดลไม่ว่างทุกตัว หรือ server ยังไม่ได้ตั้งค่าการอ่านรูป รอสักครู่แล้วลองใหม่',
          'Every model is busy, or reading pictures is not set up on this server. Wait a moment and try again.',
        ),
        reread: t(
          'อ่านรูปที่ตัดไม่สำเร็จ ยังใช้ผลจากรูปเดิมได้',
          'The crop could not be read. Your original result is still available.',
        ),
        crop: t(
          'ตัดรูปไม่สำเร็จ ลองอ่านรูปเต็มอีกครั้ง',
          'The picture could not be cropped. Try reading the whole picture again.',
        ),
        other: t(
          'อ่านรูปนี้ไม่สำเร็จ ลองให้เห็นกระดานครบทั้งสี่มุม แล้วลองใหม่',
          "We couldn't read this picture. Try showing all four corners of the board.",
        ),
      }[error.kind];

  /** one line on how the reading went: which try passed and which gates stopped the earlier ones */
  const readingSummary = (r: BoardFromPicture) => {
    const n = r.reading.attempts.length;
    const gates = [...new Set(r.reading.attempts.map((a) => a.failedGate).filter((g) => g !== null))].join(', ');
    if (!r.board)
      return t(
        `รายละเอียดการอ่าน · ไม่ผ่านใน ${n} ครั้ง`,
        `Reading details · no valid reading in ${n} ${n === 1 ? 'try' : 'tries'}`,
      );
    if (n === 1)
      return t('รายละเอียดการอ่าน · ผ่านครบ 3 ด่านในครั้งแรก', 'Reading details · passed all 3 gates on the first try');
    return t(
      `รายละเอียดการอ่าน · ผ่านในครั้งที่ ${n} (ก่อนหน้าไม่ผ่านด่าน ${gates})`,
      `Reading details · passed on try ${n} (earlier tries failed gate ${gates})`,
    );
  };

  const progress =
    phase === 'preparing'
      ? t('กำลังเตรียมรูปในเครื่อง…', 'Preparing the picture on this device…')
      : t('กำลังอ่านกระดาน…', 'Reading the board…');
  const announce = busy
    ? progress
    : error
      ? errorText
      : result?.board
        ? t(
            `อ่านสำเร็จ ดำ ${stones(result.board, 1)} ขาว ${stones(result.board, 2)} ควรตรวจ ${result.suspects.length} จุด`,
            `Read: ${stones(result.board, 1)} black, ${stones(result.board, 2)} white, ${result.suspects.length} point${result.suspects.length === 1 ? '' : 's'} to check`,
          )
        : result
          ? t('อ่านกระดานจากรูปนี้ไม่สำเร็จ', 'The board could not be read from this picture')
          : '';

  return (
    <section className="card ns-card">
      <div className="ns-head">
        <h2>
          {t('นำเข้ากระดานจากรูป', 'Import a board from a picture')} <span className="pill">Neuro-Symbolic</span>
        </h2>
        <p className="muted small">
          {t(
            'เลือกรูปกระดาน 15 × 15 ให้เห็นครบทั้งสี่มุม อ่านแล้วตรวจตำแหน่งหมากก่อนใช้กระดาน',
            'Show all four corners of a 15 × 15 board. Check the stones after reading the picture.',
          )}{' '}
          <Link className="inline-link" to="/theory#neuro">
            {t('ดูวิธีทำงานทีละขั้น →', 'See how it works, step by step →')}
          </Link>
        </p>
      </div>
      {open && (
        <div className="ns-body">
          {status === 'mock' && (
            <div className="callout note small">
              {t(
                'โหมดจำลอง เมื่อกดอ่าน รูปจะส่งไปยังเซิร์ฟเวอร์ของเว็บเท่านั้น ระบบจะแสดงกระดานตัวอย่าง',
                'Mock mode. Reading sends the picture only to this site’s server and returns a sample board.',
              )}
            </div>
          )}
          {camera ? (
            <CameraCapture
              onPhoto={(photo) => {
                setCamera(false);
                void take(photo);
              }}
              onClose={() => setCamera(false)}
            />
          ) : (
            <div
              className="ns-drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void take(e.dataTransfer.files?.[0]);
              }}
            >
              {picture ? (
                <PictureWithGrid picture={picture} result={result} alt={t('รูปที่เลือก', 'The chosen picture')} />
              ) : (
                <p className="muted">
                  {t(
                    'ลากรูปมาวาง วางจากคลิปบอร์ด (Ctrl/Cmd + V) กดเลือกรูป หรือเปิดกล้องถ่าย',
                    'Drop a picture here, paste one (Ctrl/Cmd + V), choose one, or take a photo with the camera',
                  )}
                </p>
              )}
            </div>
          )}
          {result?.reading.corners && !camera && (
            <p className="muted small">
              {t(
                'เส้นสีฟ้าคือตารางที่คำนวณจากมุมทั้งสี่ที่โมเดลระบุ จุดเล็กคือตำแหน่งหมากที่โมเดลระบุ ถ้าเส้นไม่ทับเส้นของกระดานจริง แปลว่าโมเดลระบุมุมผิด',
                "The blue lines are the grid worked out from the four corners the model pointed at; the small dots are where it pointed at stones. If the lines do not sit on the real board's lines, the corners are wrong.",
              )}
            </p>
          )}
          <div className="widget-controls">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void take(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <input
              ref={snapRef}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => {
                void take(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              className="btn"
              onClick={() => {
                setCamera(false);
                fileRef.current?.click();
              }}
              disabled={busy}
            >
              {t('เลือกรูป', 'Choose a picture')}
            </button>
            {!camera && (
              <button className="btn" onClick={openCamera} disabled={busy}>
                {picture ? t('ถ่ายใหม่ด้วยกล้อง', 'Take another photo') : t('เปิดกล้อง', 'Open the camera')}
              </button>
            )}
            <button className="btn primary" onClick={() => void read()} disabled={!picture || busy || camera}>
              {busy ? progress : t('อ่านกระดาน', 'Read the board')}
            </button>
          </div>
          {status === 'gemini' && picture && !camera && (
            <p className="muted small">
              {t(
                'เมื่อกดอ่านหรืออ่านซ้ำ เซิร์ฟเวอร์จะส่งรูปไปยัง Google Gemini ซึ่งอาจใช้รูปปรับปรุงบริการและให้คนตรวจดูได้ กรุณาใช้เฉพาะรูปกระดานที่ไม่มีข้อมูลส่วนตัว',
                'Reading or rereading sends the picture through our server to Google Gemini. Google may use it to improve services and people may review it. Use a board-only picture without personal information.',
              )}
            </p>
          )}
          {error && <div className="notice small">{errorText}</div>}
          <p className="sr-only" role="status" aria-live="polite">
            {announce}
          </p>

          {result && !camera && (
            <div className="ns-result">
              {result.board ? (
                <div className="ns-final">
                  <div className="ns-final-board">
                    <Board
                      board={result.board}
                      marks={result.suspects.map((cell) => ({ cell, kind: 'suspect' }))}
                      coords
                      label={t('กระดานที่อ่านได้', 'The board as read')}
                    />
                  </div>
                  <div className="ns-final-info">
                    <p>
                      <b>{t('อ่านได้', 'Read')}</b>:{' '}
                      {t(
                        `ดำ ${stones(result.board, 1)} ขาว ${stones(result.board, 2)}`,
                        `${stones(result.board, 1)} black, ${stones(result.board, 2)} white`,
                      )}
                      {' · '}
                      {result.winner
                        ? t(`${colorName(result.winner)}เรียงครบห้าแล้ว`, `${colorName(result.winner)} already has five`)
                        : t(
                            `ตาของ${colorName(result.toMove as Player)}`,
                            `${colorName(result.toMove as Player)} to move`,
                          )}
                    </p>
                    {result.disagreements !== null && (
                      <p className="small">
                        {t('เทียบกับการอ่านรูปเต็ม:', 'Compared with the reading of the whole picture:')}{' '}
                        {result.disagreements === 0
                          ? t('ตรงกันทุกจุด', 'they agree on every point')
                          : t(
                              `ไม่ตรงกัน ${result.disagreements} จุด`,
                              `they disagree on ${result.disagreements} point${result.disagreements === 1 ? '' : 's'}`,
                            )}
                      </p>
                    )}
                    {result.suspects.length > 0 && (
                      <div className="callout small">
                        {t(
                          `มี ${result.suspects.length} จุดที่ควรตรวจ (วงสีส้ม): หมากที่อยู่ห่างจุดตัดมากกว่าปกติ หรือจุดที่ต่างจากการอ่านรอบก่อน หลังกด "ใช้กระดานนี้" แตะแก้บนกระดานได้`,
                          `${result.suspects.length} point${result.suspects.length === 1 ? '' : 's'} to check (orange rings): stones further from their intersection than usual, or points that differ from the earlier reading. After "Use this board" you can fix them on the board.`,
                        )}
                      </div>
                    )}
                    <p className="muted small">
                      {t(
                        'ด่านตรวจจับได้เฉพาะคำตอบที่เป็นไปไม่ได้ ถ้าโมเดลระบุตำแหน่งหมากผิดแต่ยังถูกกติกา ระบบตรวจไม่ได้ จึงต้องให้คุณดูเทียบกับรูปก่อนใช้',
                        'The checks only catch answers that cannot be real. A stone placed on the wrong point that still gives a legal position slips through, so compare with the picture before using it.',
                      )}
                    </p>
                    <div className="widget-controls">
                      <button
                        className="btn primary"
                        disabled={busy || camera}
                        onClick={() =>
                          onUse({
                            board: result.board as number[],
                            toMove: (result.toMove ?? 1) as Player,
                            suspects: result.suspects,
                          })
                        }
                      >
                        {t('ใช้กระดานนี้', 'Use this board')}
                      </button>
                      {!zoomed && result.reading.corners && source && (
                        <button className="btn" onClick={() => void read(true)} disabled={busy}>
                          {t('ตัดเฉพาะกระดานแล้วอ่านใหม่', 'Crop to the board and read again')}
                        </button>
                      )}
                    </div>
                    {!zoomed && result.reading.corners && source && (
                      <p className="muted small">
                        {t(
                          'ส่งรูปที่ครอบแล้วไปอ่านใหม่ ระบบอาจลองหลายครั้งและจะวงจุดที่ต่างจากครั้งแรกไว้ให้ตรวจ',
                          'Sends the cropped board for another reading. The service may retry. Differences are marked for review.',
                        )}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="notice">
                  {t(
                    'อ่านกระดานจากรูปนี้ไม่สำเร็จ ลองให้เห็นกระดานครบทั้งสี่มุม ถ่ายตรงจากด้านบน หรือครอบเฉพาะกระดาน',
                    'The board could not be read from this picture. Try showing all four corners, shooting from straight above, or cropping it to the board.',
                  )}
                </p>
              )}
              <details className="ns-more" open={!result.board}>
                <summary>{readingSummary(result)}</summary>
                <div className="ns-reading">
                  <b>
                    {zoomed
                      ? t('อ่านรูปที่ตัดเฉพาะกระดาน', 'Reading the picture cropped to the board')
                      : t('อ่านรูป', 'Reading the picture')}
                  </b>
                  {t(
                    <p className="muted small">ข้อความเหตุผลด้านล่างเป็นภาษาอังกฤษ เพราะเป็นข้อความที่ส่งกลับให้โมเดลอ่านโดยตรง</p>,
                    null,
                  )}
                  <ol className="ns-attempts">
                    {result.reading.attempts.map((a, i) => (
                      <li key={i} className={a.failedGate ? 'fail' : 'pass'}>
                        <span className="ns-gate">
                          {t(`ครั้งที่ ${i + 1}`, `Try ${i + 1}`)} · {gateName(a)}
                        </span>
                        {a.model && (
                          <span className="muted small">
                            {t('โมเดลที่ตอบ', 'Answered by')}: <code>{a.model}</code>
                          </span>
                        )}
                        {a.errors.length > 0 && (
                          <ul className="ns-errors">
                            {a.errors.map((e, j) => (
                              <li key={j}>{e}</li>
                            ))}
                          </ul>
                        )}
                        {a.feedback && (
                          <span className="muted small">
                            {t('→ ส่งเหตุผลกลับให้โมเดลระบุใหม่', '→ the reasons were sent back for another try')}
                          </span>
                        )}
                        <details>
                          <summary className="muted small">{t('คำตอบดิบของโมเดล', 'Raw model answer')}</summary>
                          <pre className="code small">{a.raw}</pre>
                        </details>
                      </li>
                    ))}
                  </ol>
                </div>
              </details>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
