// HTTP route for reading a board from a picture. The pipeline itself (prompt,
// gates, feedback loop) is in ai/neuro-symbolic; this file only receives the
// pictures, calls a vision model (visionModel.ts, gemini.ts), and returns the
// result.
//
// The API key stays on the server: browsers never see it.
// Pictures are only held in memory for the duration of the request: they are
// not written to disk, the database or the logs.
import { Router } from 'express';
import type { Request, Response } from 'express';
import { boardFromPicture } from '@gomoku/ai/neuro-symbolic';
import type { ModelCall } from '@gomoku/ai/neuro-symbolic';
import { CELLS, EMPTY, isPlayer } from '@gomoku/shared/rules';
import { SECOND_MS } from '@gomoku/shared/time';
import { safe } from './http.ts';
import { isPicture, isTooLarge } from './pictures.ts';
import { paidOnlyRegion } from './regions.ts';
import { HTTP } from './status.ts';
import { VisionError } from './visionError.ts';
import type { VisionConfig } from './visionModel.ts';

/** A whole read shares one budget, leaving time for a reply within the 60 s function limit. */
const READ_BUDGET_MS = 50 * SECOND_MS;

/** The picture to read, and the board from an earlier reading of the same position to compare with, if any. */
interface PictureToRead {
  image: string;
  previous: number[] | null;
}

const NOT_A_PICTURE = 'image must be a PNG, JPEG or WebP data URL';

/** Is this a board of two players, whatever the browser sent? */
const isBoard = (value: unknown): value is number[] =>
  Array.isArray(value) && value.length === CELLS && value.every((stone) => stone === EMPTY || isPlayer(stone));

/** The model this request may use. Throws a VisionError if there is none, or if the browser expected another one. */
function allowedModel(req: Request, { kind, model }: VisionConfig): ModelCall {
  const expected: unknown = req.body?.expectedMode;
  // Old clients can still try the mock. No request can reach Google without explicit intent.
  const agreed = expected === kind || (expected === undefined && kind !== 'gemini');
  if (!agreed) {
    throw new VisionError(HTTP.conflict, 'picture-reading mode changed, confirm the new mode before reading');
  }
  if (!model) throw new VisionError(HTTP.unavailable, 'reading pictures is not set up on this server');
  if (paidOnlyRegion(req, kind)) {
    throw new VisionError(HTTP.unavailableHere, 'reading pictures is not available in your region on this server');
  }
  return model;
}

/** What the browser sent, checked. Throws a VisionError if it is no picture. */
function pictureOf(req: Request): PictureToRead {
  const { image, previous = null }: Record<string, unknown> = req.body ?? {};
  if (typeof image !== 'string') throw new VisionError(HTTP.badRequest, NOT_A_PICTURE);
  // the cheap size check first, so an oversized string is never scanned
  if (isTooLarge(image)) throw new VisionError(HTTP.tooLarge, 'image is too large');
  if (!isPicture(image)) throw new VisionError(HTTP.badRequest, NOT_A_PICTURE);
  if (previous !== null && !isBoard(previous)) {
    throw new VisionError(HTTP.badRequest, `previous must be a list of ${CELLS} numbers, each 0, 1 or 2`);
  }
  return { image, previous };
}

/** What may be said about a failure while reading. */
function publicError(error: unknown, timedOut: boolean): VisionError {
  if (timedOut) return new VisionError(HTTP.gatewayTimeout, 'reading the picture timed out, try again');
  return error instanceof VisionError ? error : new VisionError(HTTP.serverError, 'reading the picture failed');
}

/** Reads the picture and answers, unless the browser has gone; then the model is stopped too. */
async function readAndAnswer(res: Response, { image, previous }: PictureToRead, model: ModelCall): Promise<void> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, READ_BUDGET_MS);
  res.once('close', stop);
  try {
    res.json(await boardFromPicture(image, model, { previous, signal: controller.signal }));
  } catch (error) {
    if (res.destroyed) return;
    const { status, message } = publicError(error, controller.signal.aborted);
    console.warn('vision read failed', status);
    res.status(status).json({ error: message });
  } finally {
    clearTimeout(timer);
    res.off('close', stop);
  }
}

/**
 * The /api/vision routes (POST /read). `getVision` is called per request, so a
 * fresh mock (which counts its tries) is used each time.
 */
export function visionRouter(getVision: () => VisionConfig): Router {
  const router = Router();
  router.post(
    '/read',
    safe((req, res) => {
      try {
        const model = allowedModel(req, getVision());
        return readAndAnswer(res, pictureOf(req), model);
      } catch (refusal) {
        if (!(refusal instanceof VisionError)) throw refusal;
        return res.status(refusal.status).json({ error: refusal.message });
      }
    }),
  );
  return router;
}
