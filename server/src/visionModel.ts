// Chooses the vision model of this server.
import { mockModel } from '@gomoku/ai/neuro-symbolic';
import type { ModelCall } from '@gomoku/ai/neuro-symbolic';
import { GEMINI, geminiModel } from './gemini.ts';
import type { GeminiOptions } from './gemini.ts';

/** Which model the server uses: Gemini (an API key is set), the mock (VISION_MOCK=true), or none. */
export type VisionConfig =
  | { kind: 'off'; model: null; models: readonly [] }
  | { kind: 'gemini' | 'mock'; model: ModelCall; models: readonly string[] };
export type VisionKind = VisionConfig['kind'];

const OFF: VisionConfig = { kind: 'off', model: null, models: [] };

/** Which model this server uses, from its environment. An experiment can send the requests in its own way. */
export function modelFromEnv(
  env: NodeJS.ProcessEnv = process.env,
  options: Pick<Partial<GeminiOptions>, 'fetchImpl'> = {},
): VisionConfig {
  if (env.VISION_MOCK === 'true') return { kind: 'mock', model: mockModel(), models: ['mock'] };
  const allowed = env.VERCEL_ENV !== 'preview' || env.GEMINI_PREVIEW_ENABLED === 'true';
  if (!env.GEMINI_API_KEY || !allowed) return OFF;
  const listed = (env.GEMINI_MODELS ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  const models = listed.length ? listed : GEMINI.models;
  return { kind: 'gemini', model: geminiModel(env.GEMINI_API_KEY, { ...options, models }), models };
}
