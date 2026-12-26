// "Read a board from a picture": upload or paste a screenshot, or take a photo
// with the camera, watch the neuro-symbolic pipeline (pointing → geometry →
// rules → feedback), see the grid the model found drawn over the picture, and
// confirm the board. The picture can be read a second time, cut down to the
// board, and the two readings are compared.
import { useEffect, useRef, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { gridToPicture } from '@gomoku/ai/neuro-symbolic';
import type { Attempt, BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { SIZE, type Player } from '@gomoku/shared/rules';
import Board from './Board.tsx';
import CameraCapture from './CameraCapture.tsx';
import { canUseLiveCamera } from '../vision/cameraDevices.ts';
import { usePictureImport } from '../vision/usePictureImport.ts';
import type { Picture } from '../vision/api.ts';
import { useLang } from '../i18n/index.tsx';
import { isEnglish } from '../i18n/languages.ts';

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
        {Array.from({ length: SIZE }, (_, i) => {
          const [x1, y1] = px(0, i);
          const [x2, y2] = px(SIZE - 1, i);
          const [x3, y3] = px(i, 0);
          const [x4, y4] = px(i, SIZE - 1);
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
  const { status, retry, camera, setCamera, phase, busy, error, take, read, picture, result, zoomed } =
    usePictureImport(open, dropped);
  const fileRef = useRef<HTMLInputElement>(null);
  // where the live camera is not available, phones still open their camera app from this input
  const snapRef = useRef<HTMLInputElement>(null);

  function openCamera() {
    if (canUseLiveCamera()) setCamera(true);
    else snapRef.current?.click();
  }

  function chooseFile(e: ChangeEvent<HTMLInputElement>) {
    void take(e.currentTarget.files?.[0]);
    e.currentTarget.value = '';
  }

  const reviewing = open && !camera && (status === 'mock' || status === 'gemini');
  useEffect(() => {
    onPreview(reviewing ? (result?.board ?? null) : null);
  }, [onPreview, reviewing, result]);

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
        <button className="btn sm" onClick={retry}>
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

  const canCrop = !zoomed && !!result?.reading.corners;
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
      }[error];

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
      <div className="ns-body">
        {status === 'mock' && <div className="callout note small">{t('photo.mockModeReadingSendsPicture')}</div>}
        {camera ? (
          <CameraCapture onPhoto={take} onClose={() => setCamera(false)} />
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
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={chooseFile} />
          <input ref={snapRef} type="file" accept="image/*" capture="environment" hidden onChange={chooseFile} />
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
                    {canCrop && (
                      <button className="btn" onClick={() => void read(true)} disabled={busy}>
                        {t('photo.cropToBoardAndRead')}
                      </button>
                    )}
                  </div>
                  {canCrop && <p className="muted small">{t('photo.sendsCroppedBoardForAnother')}</p>}
                </div>
              </div>
            ) : (
              <p className="notice">{t('photo.boardCouldNotBeReadFromThis')}</p>
            )}
            <details className="ns-more" open={!result.board}>
              <summary>{readingSummary(result)}</summary>
              <div className="ns-reading">
                <b>{zoomed ? t('photo.readingPictureCroppedToBoard') : t('photo.readingPicture')}</b>
                {!isEnglish(lang) && <p className="muted small">{t('photo.reasonsInEnglish')}</p>}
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
    </section>
  );
}
