import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import type { BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { SECOND_MS } from '@gomoku/shared/time';
import { useUnsavedWork } from '../newVersion.ts';
import { FAILED, VisionError, isMode, readBoardFromPicture, visionStatus } from './api.ts';
import type { VisionMode, VisionStatus } from './api.ts';
import { cropToBoard, preparePicture } from './pictures.ts';
import type { Picture } from './pictures.ts';

/** What went wrong, in terms the card has words for. */
export type ImportError =
  'file' | 'network' | 'region' | 'quota' | 'timeout' | 'busy' | 'crop' | 'reread' | 'changed' | 'other';

const REASONS: Partial<Record<number, ImportError>> = {
  [FAILED.unreachable]: 'network',
  [FAILED.modeChanged]: 'changed',
  [FAILED.region]: 'region',
  [FAILED.quota]: 'quota',
  [FAILED.timeout]: 'timeout',
  [FAILED.busy]: 'busy',
};

const reasonOf = (error: unknown): ImportError => (error instanceof VisionError && REASONS[error.status]) || 'other';

const STATUS_LIMIT_MS = 10 * SECOND_MS;
/** A little more than the server gives itself (READ_BUDGET_MS in server/src/vision.ts). */
const READ_LIMIT_MS = 65 * SECOND_MS;

/** Whether pictures can be read, asked every time the card opens. Null until the answer is there. */
function useVisionStatus(isOpen: boolean): { status: VisionStatus | null; retry: () => void } {
  const [status, setStatus] = useState<VisionStatus | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    setStatus(null);
    if (!isOpen) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), STATUS_LIMIT_MS);
    let isCurrent = true;
    void visionStatus(controller.signal).then((answer) => {
      clearTimeout(timeout);
      if (isCurrent) setStatus(answer);
    });
    return () => {
      isCurrent = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [isOpen, revision]);
  return { status, retry: () => setRevision((n) => n + 1) };
}

/** A screenshot can be pasted straight in (Ctrl/Cmd + V) while the card is open. */
function usePastedPicture(isOpen: boolean, onPicture: (file: File | null) => void) {
  const take = useEffectEvent(onPicture);
  useEffect(() => {
    if (!isOpen) return;
    const onPaste = (event: ClipboardEvent) => {
      const picture = [...(event.clipboardData?.items ?? [])].find((item) => item.type.startsWith('image/'));
      if (!picture) return;
      event.preventDefault();
      take(picture.getAsFile());
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isOpen]);
}

/** Keep the original file, displayed picture and its reading together across crop attempts. */
interface Selection {
  source: Blob;
  picture: Picture;
  /** cut down to the board */
  zoomed: boolean;
  reading?: { mode: VisionMode; result: BoardFromPicture };
}

/** A read that cannot give an answer, for a reason the card has words for. */
class ReadError extends Error {
  readonly reason: ImportError;
  constructor(reason: ImportError) {
    super(reason);
    this.reason = reason;
  }
}

/** The picture cut down to the board that its first reading has found, and that board to compare with. */
async function cropped({ source, reading }: Selection): Promise<{ picture: Picture; previous: number[] }> {
  const { board, reading: found } = reading?.result ?? {};
  if (!found?.corners || !board) throw new ReadError('crop');
  try {
    return { picture: await cropToBoard(source, found.corners), previous: board };
  } catch {
    throw new ReadError('crop');
  }
}

/** Owns the import card's local files and requests. Only an explicit read sends a picture. */
export function usePictureImport(isOpen: boolean, dropped?: File) {
  const { status, retry } = useVisionStatus(isOpen);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [phase, setPhase] = useState<'idle' | 'preparing' | 'reading'>('idle');
  const [error, setError] = useState<ImportError | null>(null);
  const [camera, setCamera] = useState(false);
  const request = useRef<AbortController | null>(null);
  const isPreparing = useRef(false);
  const busy = phase !== 'idle';
  const isOccupied = () => busy || request.current !== null || isPreparing.current;
  useUnsavedWork(selection !== null);

  useEffect(() => {
    if (!isOpen) setCamera(false);
    return () => request.current?.abort();
  }, [isOpen]);

  // A sample or derived crop must never appear as a result of a different service.
  useLayoutEffect(() => {
    if (status) setSelection((current) => (current?.reading && current.reading.mode !== status ? null : current));
  }, [status]);

  async function take(file: Blob | null | undefined) {
    if (isOccupied() || !file?.type.startsWith('image/')) return;
    isPreparing.current = true;
    setCamera(false);
    setPhase('preparing');
    setError(null);
    setSelection(null);
    try {
      setSelection({ source: file, picture: await preparePicture(file), zoomed: false });
    } catch {
      setError('file');
    } finally {
      isPreparing.current = false;
      setPhase('idle');
    }
  }

  // A drop is consumed once. Changing the phase or service must never replay it.
  const consume = useEffectEvent(take);
  useEffect(() => {
    if (dropped) void consume(dropped);
  }, [dropped]);
  usePastedPicture(isOpen, (file) => void take(file));

  /** Reads the chosen picture, or once more what is left of it when it is cropped to the board. */
  async function readSelection(chosen: Selection, mode: VisionMode, crop: boolean, signal: AbortSignal) {
    setPhase(crop ? 'preparing' : 'reading');
    const { picture, previous } = crop ? await cropped(chosen) : { picture: chosen.picture, previous: null };
    if (signal.aborted) return;
    setPhase('reading');
    const result = await readBoardFromPicture({ image: picture.image, previous, expectedMode: mode }, signal);
    if (signal.aborted) return;
    if (crop && !result.board) throw new ReadError('reread');
    setSelection({ ...chosen, picture, zoomed: crop || chosen.zoomed, reading: { mode, result } });
  }

  async function read(crop = false) {
    if (!isOpen || camera || !selection || isOccupied() || !isMode(status)) return;
    const controller = new AbortController();
    request.current = controller;
    let isLate = false;
    const timeout = window.setTimeout(() => {
      isLate = true;
      controller.abort();
    }, READ_LIMIT_MS);
    setError(null);
    try {
      await readSelection(selection, status, crop, controller.signal);
    } catch (failure) {
      if (controller.signal.aborted) return;
      const reason = failure instanceof ReadError ? failure.reason : reasonOf(failure);
      if (reason === 'changed') retry();
      setError(reason);
    } finally {
      clearTimeout(timeout);
      if (isLate) setError('timeout');
      request.current = null;
      setPhase('idle');
    }
  }

  return {
    ...{ status, retry, camera, setCamera, phase, busy, error, take, read },
    picture: selection?.picture,
    result: selection?.reading?.result ?? null,
    zoomed: selection?.zoomed ?? false,
  };
}
