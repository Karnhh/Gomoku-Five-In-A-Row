// A picture on the import card and what was read from it.
import type { BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { FAILED, VisionError, readBoardFromPicture } from './api.ts';
import type { VisionMode } from './api.ts';
import { cropToBoard } from './pictures.ts';
import type { Picture } from './pictures.ts';

/** What went wrong, in terms the card has words for. */
export type ImportError =
  'file' | 'network' | 'region' | 'quota' | 'timeout' | 'busy' | 'crop' | 'reread' | 'changed' | 'other';

/** The reasons behind the ways a request can fail. */
const REASONS: Partial<Record<number, ImportError>> = {
  [FAILED.unreachable]: 'network',
  [FAILED.modeChanged]: 'changed',
  [FAILED.region]: 'region',
  [FAILED.quota]: 'quota',
  [FAILED.timeout]: 'timeout',
  [FAILED.busy]: 'busy',
};

/** Keep the original file, displayed picture and its reading together across crop attempts. */
export interface Selection {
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

/** Why no board was read. */
export function reasonOf(error: unknown): ImportError {
  if (error instanceof ReadError) return error.reason;
  return (error instanceof VisionError && REASONS[error.status]) || 'other';
}

interface ReadOptions {
  mode: VisionMode;
  /** cut the picture down to the board first */
  crop: boolean;
  signal: AbortSignal;
  /** the picture is on its way to the server */
  onSend: () => void;
}

/** AbortSignal.throwIfAborted is missing in Safari before 15.4. */
function stopIfAborted(signal: AbortSignal): void {
  if (signal.aborted) throw new DOMException('The request was given up', 'AbortError');
}

/** Reads the chosen picture, or once more what is left of it when it is cropped to the board. */
export async function readSelection(
  chosen: Selection,
  { mode, crop, signal, onSend }: ReadOptions,
): Promise<Selection> {
  const { picture, previous } = crop ? await cropped(chosen) : { picture: chosen.picture, previous: null };
  stopIfAborted(signal);
  onSend();
  const result = await readBoardFromPicture({ image: picture.image, previous, expectedMode: mode }, signal);
  stopIfAborted(signal);
  if (crop && !result.board) throw new ReadError('reread');
  return { ...chosen, picture, zoomed: crop || chosen.zoomed, reading: { mode, result } };
}
