import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { useUnsavedWork } from '../newVersion.ts';
import { cropToBoard, preparePicture, readBoardFromPicture, visionStatus, VisionError } from './api.ts';
import type { Picture, VisionMode, VisionStatus } from './api.ts';

type ImportError =
  'file' | 'network' | 'region' | 'quota' | 'timeout' | 'busy' | 'crop' | 'reread' | 'changed' | 'other';

function readFailure(error: unknown): ImportError {
  if (!(error instanceof VisionError)) return 'other';
  switch (error.status) {
    case 0:
      return 'network';
    case 409:
      return 'changed';
    case 451:
      return 'region';
    case 429:
      return 'quota';
    case 504:
      return 'timeout';
    case 503:
      return 'busy';
    default:
      return 'other';
  }
}

/** Keep the original file, displayed picture and its reading together across crop attempts. */
interface Selection {
  source: Blob;
  picture: Picture;
  zoomed: boolean;
  reading?: { mode: VisionMode; result: BoardFromPicture };
}

/** Owns the import card's local files and requests. Only an explicit read sends a picture. */
export function usePictureImport(open: boolean, dropped?: File) {
  const [status, setStatus] = useState<VisionStatus | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [phase, setPhase] = useState<'idle' | 'preparing' | 'reading'>('idle');
  const busy = phase !== 'idle';
  const request = useRef<AbortController | null>(null);
  const preparingFile = useRef(false);
  const [error, setError] = useState<ImportError | null>(null);
  const [camera, setCamera] = useState(false);
  const [revision, setRevision] = useState(0);
  const retry = () => setRevision((n) => n + 1);
  useUnsavedWork(selection !== null);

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
      setSelection((current) => (current?.reading && current.reading.mode !== s ? null : current));
      setStatus(s);
    });
    return () => {
      live = false;
      clearTimeout(timeout);
      controller.abort();
      request.current?.abort();
    };
  }, [open, revision]);

  async function take(file: Blob | null | undefined) {
    if (busy || request.current || preparingFile.current || !file?.type.startsWith('image/')) return;
    preparingFile.current = true;
    setCamera(false);
    setPhase('preparing');
    setError(null);
    setSelection(null);
    try {
      const picture = await preparePicture(file);
      setSelection({ source: file, picture, zoomed: false });
    } catch {
      setError('file');
    } finally {
      preparingFile.current = false;
      setPhase('idle');
    }
  }

  // A drop is consumed once. Changing the phase or service must never replay it.
  const consume = useEffectEvent(take);
  useEffect(() => {
    if (dropped) void consume(dropped);
  }, [dropped]);

  // a screenshot can be pasted straight in (Ctrl/Cmd + V) while the panel is open
  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
      if (item) {
        e.preventDefault();
        void consume(item.getAsFile());
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [open]);

  async function read(crop = false) {
    if (
      !open ||
      camera ||
      !selection ||
      busy ||
      request.current ||
      preparingFile.current ||
      (status !== 'mock' && status !== 'gemini')
    )
      return;
    const { source, picture, reading } = selection;
    const result = reading?.result;
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort('timeout'), 65_000);
    setError(null);
    let preparing = crop;
    try {
      let current = picture;
      let previous = null;
      if (crop) {
        if (!result?.reading.corners || !result.board) return;
        setPhase('preparing');
        current = await cropToBoard(source, result.reading.corners);
        if (controller.signal.aborted) return;
        previous = result.board;
        preparing = false;
      }
      setPhase('reading');
      const next = await readBoardFromPicture(current.image, previous, status, controller.signal);
      if (controller.signal.aborted) return;
      if (crop && !next.board) {
        setError('reread');
        return;
      }
      setSelection({
        source,
        picture: current,
        zoomed: crop || selection.zoomed,
        reading: { mode: status, result: next },
      });
    } catch (e) {
      if (controller.signal.aborted) return;
      const reason = preparing ? 'crop' : readFailure(e);
      if (reason === 'changed') retry();
      setError(reason);
    } finally {
      clearTimeout(timeout);
      if (controller.signal.reason === 'timeout') setError('timeout');
      request.current = null;
      setPhase('idle');
    }
  }

  return {
    status,
    retry,
    camera,
    setCamera,
    phase,
    busy,
    error,
    take,
    read,
    picture: selection?.picture,
    result: selection?.reading?.result ?? null,
    zoomed: selection?.zoomed ?? false,
  };
}
