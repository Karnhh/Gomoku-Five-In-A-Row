// The state of the import card: the picture, the camera and the request that is on its way.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { SECOND_MS } from '@gomoku/shared/time';
import { useUnsavedWork } from '../newVersion.ts';
import { isMode } from './api.ts';
import { LimitedRequest } from '../limitedRequest.ts';
import { readSelection, reasonOf } from './pictureReading.ts';
import type { ImportError, Selection } from './pictureReading.ts';
import { preparePicture } from './pictures.ts';
import { useVisionStatus } from './useVisionStatus.ts';

/** A little more than the server gives itself (READ_BUDGET_MS in server/src/vision.ts). */
const READ_LIMIT_MS = 65 * SECOND_MS;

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

/** Owns the import card's local files and requests. Only an explicit read sends a picture. */
export function usePictureImport(isOpen: boolean, dropped?: File) {
  const { status, retry } = useVisionStatus(isOpen);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [phase, setPhase] = useState<'idle' | 'preparing' | 'reading'>('idle');
  const [error, setError] = useState<ImportError | null>(null);
  const [camera, setCamera] = useState(false);
  const request = useRef<LimitedRequest | null>(null);
  const isPreparing = useRef(false);
  const busy = phase !== 'idle';
  const isOccupied = () => busy || request.current !== null || isPreparing.current;
  useUnsavedWork(selection !== null);

  useEffect(() => {
    if (!isOpen) setCamera(false);
    return () => request.current?.cancel();
  }, [isOpen]);

  // A sample or derived crop must never appear as a result of a different service.
  useLayoutEffect(() => {
    if (status) setSelection((current) => (current?.reading && current.reading.mode !== status ? null : current));
  }, [status]);

  async function take(file: Blob | null | undefined) {
    if (isOccupied() || !file) return;
    if (!file.type.startsWith('image/')) {
      setError('file');
      return;
    }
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

  async function read(crop = false) {
    if (!isOpen || camera || !selection || isOccupied() || !isMode(status)) return;
    const started = new LimitedRequest(READ_LIMIT_MS);
    const { signal } = started;
    request.current = started;
    setPhase(crop ? 'preparing' : 'reading');
    setError(null);
    try {
      setSelection(await readSelection(selection, { mode: status, crop, signal, onSend: () => setPhase('reading') }));
    } catch (failure) {
      if (signal.aborted) return;
      const reason = reasonOf(failure);
      if (reason === 'changed') retry();
      setError(reason);
    } finally {
      started.finish();
      if (started.isLate) setError('timeout');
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
