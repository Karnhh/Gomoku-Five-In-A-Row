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
import { useLang } from '../i18n/index.tsx';
import { useUnsavedWork } from '../newVersion.ts';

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
  const { t, rich, num, list, lang } = useLang();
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
  useUnsavedWork(picture !== null);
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
        {t('photo.checkingPhotoImport')}
      </p>
    );
  if (status === 'off' || status === 'unreachable' || status === 'restricted')
    return (
      <div className="callout">
        <p role="status">
          {status === 'off'
            ? t('photo.photoImportIsOffYou')
            : status === 'restricted'
              ? t('photo.photoImportIsUnavailableIn')
              : t('photo.photoImportIsUnreachableTry')}
        </p>
        <button className="btn sm" onClick={() => setRetry((n) => n + 1)}>
          {t('common.tryAgain')}
        </button>
      </div>
    );
  const gateName = (a: Attempt) =>
    a.failedGate === 1
      ? t('photo.failedGate1AnswerFormat')
      : a.failedGate === 2
        ? t('photo.failedGate2PositionsOn')
        : a.failedGate === 3
          ? t('photo.failedGate3BreaksRules')
          : t('photo.passedAll3Gates');

  const colorName = (c: Player) => (c === 1 ? t('common.black') : t('common.white'));
  const stones = (b: number[], v: number) => b.filter((x) => x === v).length;

  const errorText = !error
    ? ''
    : {
        changed: t('photo.photoServiceChangedCheckWho'),
        file: t('photo.thisFileCouldNotBe'),
        network: t('common.couldNotReachServerCheck'),
        region: t('photo.readingPicturesIsNotAvailable'),
        quota: t('photo.everyModelIsRateLimited'),
        timeout: t('photo.itTookTooLongTry'),
        busy: t('photo.everyModelIsBusyOr'),
        reread: t('photo.cropCouldNotBeRead'),
        crop: t('photo.pictureCouldNotBeCropped'),
        other: t('photo.weCouldntReadThisPicture'),
      }[error.kind];

  /** one line on how the reading went: which try passed and which gates stopped the earlier ones */
  const readingSummary = (r: BoardFromPicture) => {
    const n = r.reading.attempts.length;
    const failed = new Set(r.reading.attempts.map((a) => a.failedGate).filter((g) => g !== null));
    const gates = list([...failed].map((g) => num(g)));
    if (!r.board) return t('photo.readingDetailsNoValidReading', { tries: n });
    if (n === 1) return t('photo.readingDetailsPassedAll3');
    return t('photo.readingDetailsPassedOnTry', { tries: n, gates });
  };

  const progress = phase === 'preparing' ? t('photo.preparingPictureOnThisDevice') : t('photo.readingBoard');
  const announce = busy
    ? progress
    : error
      ? errorText
      : result?.board
        ? t('photo.readBlackWhitePointPoints', {
            black: stones(result.board, 1),
            white: stones(result.board, 2),
            points: result.suspects.length,
          })
        : result
          ? t('photo.boardCouldNotBeRead')
          : '';

  return (
    <section className="card ns-card">
      <div className="ns-head">
        <h2>
          {t('common.importBoardFromPicture')} <span className="pill">{t('photo.neuroSymbolic')}</span>
        </h2>
        <p className="muted small">
          {t('photo.showAllFourCornersOf')}{' '}
          <Link className="inline-link" to="/theory#neuro">
            {t('photo.seeHowItWorksStep')}
          </Link>
        </p>
      </div>
      {open && (
        <div className="ns-body">
          {status === 'mock' && <div className="callout note small">{t('photo.mockModeReadingSendsPicture')}</div>}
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
                <PictureWithGrid picture={picture} result={result} alt={t('photo.chosenPicture')} />
              ) : (
                <p className="muted">{t('photo.dropPictureHerePasteOne')}</p>
              )}
            </div>
          )}
          {result?.reading.corners && !camera && <p className="muted small">{t('photo.blueLinesAreGridWorked')}</p>}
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
              {t('photo.choosePicture')}
            </button>
            {!camera && (
              <button className="btn" onClick={openCamera} disabled={busy}>
                {picture ? t('photo.takeAnotherPhoto') : t('photo.openCamera')}
              </button>
            )}
            <button className="btn primary" onClick={() => void read()} disabled={!picture || busy || camera}>
              {busy ? progress : t('photo.readBoard')}
            </button>
          </div>
          {status === 'gemini' && picture && !camera && (
            <p className="muted small">{t('photo.readingOrRereadingSendsPicture')}</p>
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
                      label={t('common.boardAsRead')}
                    />
                  </div>
                  <div className="ns-final-info">
                    <p>
                      {rich('photo.blackWhite', { black: stones(result.board, 1), white: stones(result.board, 2) })}
                      {t('common.separator')}
                      {result.winner
                        ? t('photo.alreadyHasFive', { color: colorName(result.winner) })
                        : t('common.colorToMove', { color: colorName(result.toMove as Player) })}
                    </p>
                    {result.disagreements !== null && (
                      <p className="small">
                        {result.disagreements === 0
                          ? t('photo.theyAgreeOnEveryPoint')
                          : t('photo.theyDisagreeOnPointPoints', { points: result.disagreements })}
                      </p>
                    )}
                    {result.suspects.length > 0 && (
                      <div className="callout small">
                        {t('photo.pointPointsToCheckOrange', { points: result.suspects.length })}
                      </div>
                    )}
                    <p className="muted small">{t('photo.checksOnlyCatchAnswersThat')}</p>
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
                        {t('photo.useThisBoard')}
                      </button>
                      {!zoomed && result.reading.corners && source && (
                        <button className="btn" onClick={() => void read(true)} disabled={busy}>
                          {t('photo.cropToBoardAndRead')}
                        </button>
                      )}
                    </div>
                    {!zoomed && result.reading.corners && source && (
                      <p className="muted small">{t('photo.sendsCroppedBoardForAnother')}</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="notice">{t('photo.boardCouldNotBeReadFromThis')}</p>
              )}
              <details className="ns-more" open={!result.board}>
                <summary>{readingSummary(result)}</summary>
                <div className="ns-reading">
                  <b>{zoomed ? t('photo.readingPictureCroppedToBoard') : t('photo.readingPicture')}</b>
                  {!lang.startsWith('en') && <p className="muted small">{t('photo.reasonsInEnglish')}</p>}
                  <ol className="ns-attempts">
                    {result.reading.attempts.map((a, i) => (
                      <li key={i} className={a.failedGate ? 'fail' : 'pass'}>
                        <span className="ns-gate">
                          {t('photo.try', { try: i + 1 })}
                          {t('common.separator')}
                          {gateName(a)}
                        </span>
                        {a.model && (
                          <span className="muted small">
                            {rich('photo.answeredBy', { model: <code>{a.model}</code> })}
                          </span>
                        )}
                        {a.errors.length > 0 && (
                          <ul className="ns-errors" lang="en" dir="ltr">
                            {a.errors.map((e, j) => (
                              <li key={j}>{e}</li>
                            ))}
                          </ul>
                        )}
                        {a.feedback && <span className="muted small">{t('photo.reasonsWereSentBackFor')}</span>}
                        <details>
                          <summary className="muted small">{t('photo.rawModelAnswer')}</summary>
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
