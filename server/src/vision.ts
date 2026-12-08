// HTTP route for reading a board from a picture. The pipeline itself (prompt,
// gates, feedback loop) is in ai/neuro-symbolic; this file only receives the
// pictures, calls a vision model, and returns the result.
//
// The model is Google Gemini, through its OpenAI-compatible chat API
// (GEMINI_API_KEY). It has a list of models. When a model is busy or out of
// quota for the moment, the next one in the list is tried, so a crowded model
// does not stop the feature. Errors that another model cannot fix (bad key,
// bad request) stop at once.
//
// The API key stays on the server: browsers never see it.
// Pictures are only held in memory for the duration of the request: they are
// not written to disk, the database or the logs.

import { Router } from 'express';
import type { NextFunction, Request, Response as ExpressResponse } from 'express';
import { CELLS } from '@gomoku/shared/rules';
import { boardFromPicture, mockModel } from '@gomoku/ai/neuro-symbolic';
import type { ChatMessage, ModelCall, ResponseFormat } from '@gomoku/ai/neuro-symbolic';

export const GEMINI = {
  url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  // Tried in this order; later ones are the fallbacks.
  // gemini-robotics-er-2-preview: built for locating things in pictures; on a real
  //   28-stone photo it placed every stone right. Its free tier is only 20 requests
  //   a day per project. It is a preview model, so Google may change or withdraw
  //   it; then the next model takes over (404 counts as "try another").
  // gemini-3.5-flash-lite: stable, reads images, free tier, cheap and fast.
  // gemini-3.1-flash-lite: the previous stable flash-lite.
  // No temperature is sent: Gemini 3.6+ and 4 ignore it and will reject it in future.
  models: ['gemini-robotics-er-2-preview', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],
};

/** The page shrinks screenshots well below this. */
const MAX_IMAGE_CHARS = 3_500_000;
const IMAGE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export class VisionError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

/** Busy, out of quota for now, briefly broken, or this model does not exist (any more): another model may work. */
const worthTryingAnother = (status: number) => status === 404 || status === 408 || status === 429 || status >= 500;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * A model call that walks the model list. If every model is busy, it waits a
 * moment and walks the list once more before giving up. A model that has not
 * answered within `timeoutMs` counts as busy, so a stuck model cannot hold the
 * request until the host cuts it off (60 s on Vercel).
 *
 * The answer shape is sent as a JSON schema ("structured output"), so the
 * model cannot write broken JSON. A model that refuses that option (400) is
 * asked again at once without it, and remembered, so no model is lost over it.
 */
export function geminiModel(
  apiKey: string,
  options: { models?: string[]; fetchImpl?: typeof fetch; pauseMs?: number; timeoutMs?: number } = {},
): ModelCall {
  const models = options.models?.length ? options.models : GEMINI.models;
  const fetchImpl = options.fetchImpl ?? fetch;
  const pauseMs = options.pauseMs ?? 1500;
  const timeoutMs = options.timeoutMs ?? 25_000;
  const noSchema = new Set<string>();
  return async (messages: ChatMessage[], format?: ResponseFormat) => {
    let last = { status: 503, detail: '' };
    for (let round = 0; round < 2; round++) {
      if (round > 0) await sleep(pauseMs);
      for (const model of models) {
        let res: Response;
        let text: string;
        try {
          const withSchema = !!format && !noSchema.has(model);
          const send = (schema: boolean) => fetchImpl(GEMINI.url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({ model, messages, ...(schema ? { response_format: format } : {}) }),
            signal: AbortSignal.timeout(timeoutMs),
          });
          res = await send(withSchema);
          text = await res.text();
          if (res.status === 400 && withSchema) {
            noSchema.add(model);
            res = await send(false);
            text = await res.text();
          }
        } catch (e) {
          const slow = (e as Error).name === 'TimeoutError';
          last = { status: 503, detail: `${model}: ${slow ? `no answer within ${timeoutMs / 1000} s` : (e as Error).message}` };
          continue;
        }
        if (res.ok) {
          try {
            const data = JSON.parse(text) as { choices?: { message?: { content?: string } }[] };
            return { text: data.choices?.[0]?.message?.content ?? '', model };
          } catch {
            last = { status: 503, detail: `${model}: the answer was not JSON` };
            continue;
          }
        }
        last = { status: res.status, detail: `${model} (${res.status}) ${text.slice(0, 200)}` };
        if (!worthTryingAnother(res.status)) throw new VisionError(502, `model request failed: ${last.detail}`);
      }
    }
    throw new VisionError(last.status === 429 ? 429 : 503, `every model is busy or out of quota: ${last.detail}`);
  };
}

export type VisionKind = 'gemini' | 'mock' | 'off';

/** Which model this server uses, from its environment. */
export function modelFromEnv(env: NodeJS.ProcessEnv = process.env): { kind: VisionKind; model: ModelCall | null; models: string[] } {
  if (env.VISION_MOCK === 'true') return { kind: 'mock', model: mockModel(), models: ['mock'] };
  if (!env.GEMINI_API_KEY) return { kind: 'off', model: null, models: [] };
  const listed = (env.GEMINI_MODELS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const models = listed.length ? listed : GEMINI.models;
  return { kind: 'gemini', model: geminiModel(env.GEMINI_API_KEY, { models }), models };
}

type Handler = (req: Request, res: ExpressResponse) => unknown;
const safe = (fn: Handler) => (req: Request, res: ExpressResponse, next: NextFunction) => {
  Promise.resolve().then(() => fn(req, res)).catch(next);
};

/** `getModel` is called per request, so a fresh mock (which counts its tries) is used each time. */
export function visionRouter(getModel: () => ModelCall | null): Router {
  const router = Router();
  router.post('/read', safe(async (req, res) => {
    const model = getModel();
    if (!model) return res.status(503).json({ error: 'reading pictures is not set up on this server (no GEMINI_API_KEY)' });
    const image = req.body?.image;
    if (typeof image !== 'string' || !IMAGE.test(image)) return res.status(400).json({ error: 'image must be a PNG, JPEG or WebP data URL' });
    if (image.length > MAX_IMAGE_CHARS) return res.status(413).json({ error: 'image is too large' });
    // the board from an earlier reading of the same position, to compare with (optional)
    const previous = req.body?.previous ?? null;
    if (previous !== null && !(Array.isArray(previous) && previous.length === CELLS && previous.every((v) => v === 0 || v === 1 || v === 2))) {
      return res.status(400).json({ error: `previous must be a list of ${CELLS} numbers, each 0, 1 or 2` });
    }
    try {
      const result = await boardFromPicture(image, model, { previous });
      return res.json(result);
    } catch (e) {
      if (e instanceof VisionError) {
        // one line in the server log, to see quota or model problems; no picture, no key
        console.warn(`vision: ${e.status} ${e.message}`);
        return res.status(e.status).json({ error: e.message });
      }
      throw e;
    }
  }));
  return router;
}
