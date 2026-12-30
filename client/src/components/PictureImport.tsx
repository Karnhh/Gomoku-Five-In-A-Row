// "Read a board from a picture": upload or paste a screenshot, or take a photo
// with the camera, watch the neuro-symbolic pipeline (pointing → geometry →
// rules → feedback), see the grid the model found drawn over the picture, and
// confirm the board. The picture can be read a second time, cut down to the
// board, and the two readings are compared.
import { useEffect, useRef, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { countStones } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';
import type { MessageKey } from '../i18n/index.tsx';
import { isMode } from '../vision/api.ts';
import type { VisionStatus } from '../vision/api.ts';
import { canUseLiveCamera } from '../vision/cameraDevices.ts';
import { usePictureImport } from '../vision/usePictureImport.ts';
import type { ImportError } from '../vision/pictureReading.ts';
import CameraCapture from './CameraCapture.tsx';
import { PictureResult } from './PictureResult.tsx';
import type { ImportedBoard } from './PictureResult.tsx';
import { PictureWithGrid } from './PictureWithGrid.tsx';

interface Props {
  open: boolean;
  /** a picture dropped on the page */
  dropped?: File;
  onPreview: (board: number[] | null) => void;
  /** receives the board once the person confirms it */
  onUse: (board: ImportedBoard) => void;
}

/** What the page says about each way to fail. */
const ERRORS: Record<ImportError, MessageKey> = {
  changed: 'photo.photoServiceChangedCheckWho',
  file: 'photo.thisFileCouldNotBe',
  network: 'common.couldNotReachServerCheck',
  region: 'photo.readingPicturesIsNotAvailable',
  quota: 'photo.everyModelIsRateLimited',
  timeout: 'photo.itTookTooLongTry',
  busy: 'photo.everyModelIsBusyOr',
  reread: 'photo.cropCouldNotBeRead',
  crop: 'photo.pictureCouldNotBeCropped',
  other: 'photo.weCouldntReadThisPicture',
};

type Import = ReturnType<typeof usePictureImport>;

/** The import card on the analysis page. */
export default function PictureImport({ onUse, open, dropped, onPreview }: Props) {
  const picture = usePictureImport(open, dropped);
  const { status, camera, result } = picture;
  const board = result?.board ?? null;
  const isReviewing = open && !camera && isMode(status);
  useEffect(() => onPreview(isReviewing ? board : null), [onPreview, isReviewing, board]);

  if (!open) return null;
  if (!isMode(status)) return <NotAvailable status={status} retry={picture.retry} />;
  return <ImportCard picture={picture} onUse={onUse} />;
}

/** Until the service has answered, or if it cannot read pictures now. */
function NotAvailable({ status, retry }: { status: VisionStatus | null; retry: () => void }) {
  const { t } = useLang();
  if (status === null) {
    return (
      <p className="muted" role="status">
        {t('photo.checkingPhotoImport')}
      </p>
    );
  }
  const why = {
    off: t('photo.photoImportIsOffYou'),
    restricted: t('photo.photoImportIsUnavailableIn'),
    unreachable: t('photo.photoImportIsUnreachableTry'),
  };
  return (
    <div className="callout">
      <p role="status">{status in why && why[status as keyof typeof why]}</p>
      <button className="btn sm" onClick={retry}>
        {t('common.tryAgain')}
      </button>
    </div>
  );
}

/** The card with the picture or the camera, the buttons, and what came out of the reading. */
function ImportCard({ picture: all, onUse }: { picture: Import; onUse: Props['onUse'] }) {
  const { t } = useLang();
  const { status, camera, setCamera, busy, error, take, read, picture, result, zoomed } = all;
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
          <CameraCapture onPhoto={(photo) => void take(photo)} onClose={() => setCamera(false)} />
        ) : (
          <div
            className="ns-drop"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void take(event.dataTransfer.files?.[0]);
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
        <PictureButtons picture={all} />
        {status === 'gemini' && picture && !camera && (
          <p className="muted small">{t('photo.readingOrRereadingSendsPicture')}</p>
        )}
        {error && <div className="notice small">{t(ERRORS[error])}</div>}
        <Announcement picture={all} />
        {result && !camera && (
          <PictureResult result={result} busy={busy} zoomed={zoomed} onUse={onUse} onCrop={() => void read(true)} />
        )}
      </div>
    </section>
  );
}

/** The ways to a picture, and the button that has it read. */
function PictureButtons({ picture: { camera, setCamera, busy, phase, picture, take, read } }: { picture: Import }) {
  const { t } = useLang();
  const fileInput = useRef<HTMLInputElement>(null);
  // where the live camera is not available, phones still open their camera app from this input
  const cameraInput = useRef<HTMLInputElement>(null);
  const progress = useProgress(phase);

  function openCamera() {
    if (canUseLiveCamera()) setCamera(true);
    else cameraInput.current?.click();
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    void take(event.currentTarget.files?.[0]);
    event.currentTarget.value = '';
  }

  return (
    <div className="widget-controls">
      <input ref={fileInput} type="file" accept="image/*" hidden onChange={chooseFile} />
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={chooseFile} />
      <button
        className="btn"
        onClick={() => {
          setCamera(false);
          fileInput.current?.click();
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
        {progress ?? t('photo.readBoard')}
      </button>
    </div>
  );
}

/** What is happening to the picture right now, or null. */
function useProgress(phase: Import['phase']): string | null {
  const { t } = useLang();
  if (phase === 'idle') return null;
  return phase === 'preparing' ? t('photo.preparingPictureOnThisDevice') : t('photo.readingBoard');
}

/** The same news for those who hear the page. */
function Announcement({ picture: { phase, error, result } }: { picture: Import }) {
  const { t } = useLang();
  const progress = useProgress(phase);
  const news = () => {
    if (progress || error) return progress ?? (error && t(ERRORS[error]));
    if (!result) return '';
    if (!result.board) return t('photo.boardCouldNotBeRead');
    return t('photo.readBlackWhitePointPoints', { ...countStones(result.board), points: result.suspects.length });
  };
  return (
    <p className="sr-only" role="status" aria-live="polite">
      {news()}
    </p>
  );
}
