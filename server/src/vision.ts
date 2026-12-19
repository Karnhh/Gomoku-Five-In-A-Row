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
import { setTimeout as wait } from 'node:timers/promises';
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

/** Only public, fixed messages belong here. Provider bodies and thrown errors may contain user data. */
export class VisionError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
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

/** A whole read shares one budget, leaving time for a reply within the 60 s function limit. */
const READ_BUDGET_MS = 50_000;

/**
 * A model call that walks the model list. If every model is busy, it waits a
 * moment and walks the list once more before giving up. A model that has not
 * answered within `timeoutMs` counts as busy. The caller's signal can stop all
 * attempts, including the wait between rounds and the feedback loop.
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
  return async (messages: ChatMessage[], format?: ResponseFormat, signal?: AbortSignal) => {
    let lastStatus = 503;
    for (let round = 0; round < 2; round++) {
      if (round > 0) await wait(pauseMs, undefined, { signal });
      for (const model of models) {
        let res: Response;
        try {
          const withSchema = !!format && !noSchema.has(model);
          const send = (schema: boolean) => {
            signal?.throwIfAborted();
            const attempt = AbortSignal.timeout(timeoutMs);
            return fetchImpl(GEMINI.url, {
              method: 'POST',
              redirect: 'error',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
              body: JSON.stringify({ model, messages, ...(schema ? { response_format: format } : {}) }),
              signal: signal ? AbortSignal.any([signal, attempt]) : attempt,
            });
          };
          res = await send(withSchema);
          if (res.status === 400 && withSchema) {
            await res.body?.cancel();
            noSchema.add(model);
            res = await send(false);
          }
          if (res.ok) {
            const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
            const content = data.choices?.[0]?.message?.content;
            return { text: typeof content === 'string' ? content : '', model };
          }
          await res.body?.cancel();
        } catch {
          signal?.throwIfAborted();
          lastStatus = 503;
          continue;
        }
        lastStatus = res.status;
        if (!worthTryingAnother(res.status))
          throw new VisionError(502, 'the picture-reading service refused the request');
      }
    }
    throw new VisionError(
      lastStatus === 429 ? 429 : 503,
      'every model is busy or out of quota for now; try again later',
    );
  };
}

/** Which model the server uses: Gemini (an API key is set), the mock (VISION_MOCK=true), or none. */
export type VisionKind = 'gemini' | 'mock' | 'off';
export type VisionConfig =
  { kind: 'off'; model: null; models: [] } | { kind: 'gemini' | 'mock'; model: ModelCall; models: string[] };

/** Which model this server uses, from its environment. */
export function modelFromEnv(env: NodeJS.ProcessEnv = process.env): VisionConfig {
  if (env.VISION_MOCK === 'true') return { kind: 'mock', model: mockModel(), models: ['mock'] };
  if (!env.GEMINI_API_KEY || (env.VERCEL_ENV === 'preview' && env.GEMINI_PREVIEW_ENABLED !== 'true'))
    return { kind: 'off', model: null, models: [] };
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

const regions = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });

/** Only trust Vercel's country header on Vercel. Don't use the free tier there if location is unknown. */
export function paidOnlyRegion(
  req: Request,
  env: NodeJS.ProcessEnv = process.env,
  kind: VisionKind = modelFromEnv(env).kind,
): boolean {
  if (!env.VERCEL || env.GEMINI_PAID === 'true' || kind !== 'gemini') return false;
  const country = (req.header('x-vercel-ip-country') ?? '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country) || ['ZZ', 'EU', 'UN'].includes(country) || !regions.of(country)) return true;
  return PAID_ONLY_COUNTRIES.has(new Intl.Locale('en-' + country).region ?? country);
}

/**
 * The /api/vision routes (POST /read). `getVision` is called per request, so a
 * fresh mock (which counts its tries) is used each time.
 */
export function visionRouter(getVision: () => VisionConfig): Router {
  const router = Router();
  router.post(
    '/read',
    safe(async (req, res) => {
      const { kind, model } = getVision();
      const expected = req.body?.expectedMode;
      // Old clients can still try the mock. No request can reach Google without explicit intent.
      if (expected !== kind && !(expected === undefined && kind !== 'gemini'))
        return res.status(409).json({ error: 'picture-reading mode changed, confirm the new mode before reading' });
      if (!model) return res.status(503).json({ error: 'reading pictures is not set up on this server' });
      if (paidOnlyRegion(req, process.env, kind))
        return res.status(451).json({ error: 'reading pictures is not available in your region on this server' });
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
      const controller = new AbortController();
      const stop = () => controller.abort();
      const timer = setTimeout(stop, READ_BUDGET_MS);
      res.once('close', stop);
      try {
        const result = await boardFromPicture(image, model, { previous, signal: controller.signal });
        return res.json(result);
      } catch (e) {
        if (res.destroyed) return;
        const failure = controller.signal.aborted
          ? new VisionError(504, 'reading the picture timed out, try again')
          : e instanceof VisionError
            ? e
            : new VisionError(500, 'reading the picture failed');
        console.warn('vision read failed', failure.status);
        return res.status(failure.status).json({ error: failure.message });
      } finally {
        clearTimeout(timer);
        res.off('close', stop);
      }
    }),
  );
  return router;
}
