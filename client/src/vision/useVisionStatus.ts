// Asks the server whether it can read pictures.
import { useEffect, useState } from 'react';
import { SECOND_MS } from '@gomoku/shared/time';
import { visionStatus } from './api.ts';
import type { VisionStatus } from './api.ts';
import { LimitedRequest } from '../limitedRequest.ts';

/** A server that has not answered by then counts as out of reach. */
const STATUS_LIMIT_MS = 10 * SECOND_MS;

/** Whether pictures can be read, asked every time the card opens. Null until the answer is there. */
export function useVisionStatus(isOpen: boolean): { status: VisionStatus | null; retry: () => void } {
  const [status, setStatus] = useState<VisionStatus | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    setStatus(null);
    if (!isOpen) return;
    const request = new LimitedRequest(STATUS_LIMIT_MS);
    let isCurrent = true;
    void visionStatus(request.signal).then((answer) => {
      request.finish();
      if (isCurrent) setStatus(answer);
    });
    return () => {
      isCurrent = false;
      request.cancel();
    };
  }, [isOpen, revision]);
  return { status, retry: () => setRevision((count) => count + 1) };
}
