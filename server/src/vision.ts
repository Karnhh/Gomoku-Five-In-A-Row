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
import type { Request } from 'express';
import { safe } from './http.ts';
import { CELLS } from '@gomoku/shared/rules';
import { boardFromPicture, mockModel } from '@gomoku/ai/neuro-symbolic';
import type { ChatMessage, ModelCall, ResponseFormat } from '@gomoku/ai/neuro-symbolic';

/** Gemini's OpenAI-compatible endpoint and the models to use, in order. */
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

/** Longest data URL accepted. The page shrinks screenshots well below this. */
const MAX_IMAGE_CHARS = 3_500_000;
/** A PNG, JPEG or WebP picture as a base64 data URL. */
const IMAGE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

/**
 * A failure to report to the browser, with the HTTP status to answer with.
 * `message` is shown to the person; `detail` (what the model service said) goes
 * to the server log only, since it can name the project or the account.
 */
export class VisionError extends Error {
  status: number;
  detail: string;
  constructor(status: number, message: string, detail = '') {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

/** The first bytes every file of each picture type starts with. */
const SIGNATURES: Record<string, (b: Buffer) => boolean> = {
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

/** Does the data URL really hold a picture of the type it claims (not just any data labelled as one)? */
export function isRealPicture(dataUrl: string): boolean {
  const m = /^data:image\/(png|jpeg|webp);base64,/.exec(dataUrl);
  if (!m) return false;
  const head = Buffer.from(dataUrl.slice(m[0].length, m[0].length + 24), 'base64');
  return SIGNATURES[m[1]](head);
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
          const send = (schema: boolean) =>
            fetchImpl(GEMINI.url, {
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
          last = {
            status: 503,
            detail: `${model}: ${slow ? `no answer within ${timeoutMs / 1000} s` : (e as Error).message}`,
          };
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
        if (!worthTryingAnother(res.status))
          throw new VisionError(
            502,
            'the picture-reading service refused the request',
            `model request failed: ${last.detail}`,
          );
      }
    }
    throw new VisionError(
      last.status === 429 ? 429 : 503,
      'every model is busy or out of quota for now; try again later',
      `every model is busy or out of quota: ${last.detail}`,
    );
  };
}

/** Which model the server uses: Gemini (an API key is set), the mock (VISION_MOCK=true), or none. */
export type VisionKind = 'gemini' | 'mock' | 'off';

/** Which model this server uses, from its environment. */
export function modelFromEnv(env: NodeJS.ProcessEnv = process.env): {
  kind: VisionKind;
  model: ModelCall | null;
  models: string[];
} {
  if (env.VISION_MOCK === 'true') return { kind: 'mock', model: mockModel(), models: ['mock'] };
  if (!env.GEMINI_API_KEY) return { kind: 'off', model: null, models: [] };
  const listed = (env.GEMINI_MODELS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const models = listed.length ? listed : GEMINI.models;
  return { kind: 'gemini', model: geminiModel(env.GEMINI_API_KEY, { models }), models };
}

/**
 * Where the Gemini API terms allow only paid use when an app serves end users:
 * the European Union and the rest of the EEA (Iceland, Liechtenstein, Norway),
 * Switzerland and the United Kingdom. Country codes as ISO 3166-1 alpha-2.
 */
const PAID_ONLY_COUNTRIES = new Set([
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
  'IS',
  'LI',
  'NO',
  'CH',
  'GB',
]);

/**
 * Must this request be refused to keep within the Gemini API terms? Only when
 * the real Gemini model is used on its free quota (GEMINI_PAID is not "true")
 * and Vercel reports the visitor in one of those countries. Vercel's edge sets
 * x-vercel-ip-country itself, so a client cannot change it; off Vercel there is
 * no reliable country, and nothing is refused.
 */
export function paidOnlyRegion(req: Request, env: NodeJS.ProcessEnv = process.env): boolean {
  if (!env.VERCEL || env.GEMINI_PAID === 'true' || modelFromEnv(env).kind !== 'gemini') return false;
  return PAID_ONLY_COUNTRIES.has((req.header('x-vercel-ip-country') ?? '').toUpperCase());
}

/**
 * The /api/vision routes (POST /read). `getModel` is called per request, so a
 * fresh mock (which counts its tries) is used each time.
 */
export function visionRouter(getModel: () => ModelCall | null): Router {
  const router = Router();
  router.post(
    '/read',
    safe(async (req, res) => {
      if (paidOnlyRegion(req))
        return res.status(451).json({ error: 'reading pictures is not available in your region on this server' });
      const model = getModel();
      if (!model)
        return res.status(503).json({ error: 'reading pictures is not set up on this server (no GEMINI_API_KEY)' });
      const image = req.body?.image;
      if (typeof image !== 'string')
        return res.status(400).json({ error: 'image must be a PNG, JPEG or WebP data URL' });
      // the cheap size check first, so an oversized string is never scanned
      if (image.length > MAX_IMAGE_CHARS) return res.status(413).json({ error: 'image is too large' });
      if (!IMAGE.test(image) || !isRealPicture(image))
        return res.status(400).json({ error: 'image must be a PNG, JPEG or WebP data URL' });
      // the board from an earlier reading of the same position, to compare with (optional)
      const previous = req.body?.previous ?? null;
      if (
        previous !== null &&
        !(Array.isArray(previous) && previous.length === CELLS && previous.every((v) => v === 0 || v === 1 || v === 2))
      ) {
        return res.status(400).json({ error: `previous must be a list of ${CELLS} numbers, each 0, 1 or 2` });
      }
      try {
        const result = await boardFromPicture(image, model, { previous });
        return res.json(result);
      } catch (e) {
        if (e instanceof VisionError) {
          // one line in the server log, to see quota or model problems; no picture, no key
          console.warn(`vision: ${e.status} ${e.message}${e.detail ? ` (${e.detail})` : ''}`);
          return res.status(e.status).json({ error: e.message });
        }
        throw e;
      }
    }),
  );
  return router;
}
