// The vision model: Google Gemini, through its OpenAI-compatible chat API
// (GEMINI_API_KEY). It has a list of models. When a model is busy or out of
// quota for the moment, the next one in the list is tried, so a crowded model
// does not stop the feature. Errors that another model cannot fix (bad key,
// bad request) stop at once.
import { setTimeout as wait } from 'node:timers/promises';
import type { ChatMessage, ModelCall, ModelReply, ResponseFormat } from '@gomoku/ai/neuro-symbolic';
import { SECOND_MS } from '@gomoku/shared/time';
import { HTTP } from './status.ts';
import { VisionError } from './visionError.ts';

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
} as const;

/** How often the list is walked: a model that was busy may be free a moment later. */
const ROUNDS = 2;

/** Settings of the client; tests replace the network and the waiting. */
export interface GeminiOptions {
  models: readonly string[];
  fetchImpl: typeof fetch;
  /** between two walks of the list */
  pauseMs: number;
  /** a model that has not answered within this time counts as busy */
  timeoutMs: number;
}

const DEFAULTS: GeminiOptions = {
  models: GEMINI.models,
  fetchImpl: (...request) => fetch(...request),
  pauseMs: 1.5 * SECOND_MS,
  timeoutMs: 25 * SECOND_MS,
};

/** One question to the vision model, and the signal that takes it back. */
interface Question {
  messages: ChatMessage[];
  format?: ResponseFormat;
  signal?: AbortSignal;
}

/** Busy, out of quota for now, briefly broken, or this model does not exist (any more): another model may work. */
const worthTryingAnother = (status: number) =>
  status === HTTP.notFound || status === HTTP.timeout || status === HTTP.tooManyRequests || status >= HTTP.serverError;

/** The text of an answer in the shape of OpenAI's chat API, or '' if it has none. */
async function textOf(res: Response): Promise<string> {
  const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
  const content = data.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content : '';
}

/**
 * The answer shape is sent as a JSON schema ("structured output"), so the
 * model cannot write broken JSON. A model that refuses that option (400) is
 * asked again at once without it, and remembered, so no model is lost over it.
 */
class GeminiClient {
  /** Has the key inside, where no log of this object would show it. */
  private readonly authorization: () => string;
  private readonly options: GeminiOptions;
  private readonly refusesSchema = new Set<string>();

  constructor(apiKey: string, options: GeminiOptions) {
    this.authorization = () => `Bearer ${apiKey}`;
    this.options = options;
  }

  /** Walks the model list; if every model is busy, waits a moment and walks it once more before giving up. */
  async answer(question: Question): Promise<ModelReply> {
    let lastStatus: number = HTTP.unavailable;
    for (let round = 0; round < ROUNDS; round++) {
      if (round > 0) await wait(this.options.pauseMs, undefined, { signal: question.signal });
      for (const model of this.options.models) {
        const reply = await this.ask(model, question);
        if ('text' in reply) return reply;
        lastStatus = reply.busy;
      }
    }
    throw new VisionError(
      lastStatus === HTTP.tooManyRequests ? HTTP.tooManyRequests : HTTP.unavailable,
      'every model is busy or out of quota for now; try again later',
    );
  }

  /** One model's answer, or the status that says it is busy. */
  private async ask(model: string, question: Question): Promise<{ text: string; model: string } | { busy: number }> {
    let status: number;
    try {
      const res = await this.send(model, question);
      if (res.ok) return { text: await textOf(res), model };
      await res.body?.cancel();
      ({ status } = res);
    } catch {
      question.signal?.throwIfAborted();
      return { busy: HTTP.unavailable };
    }
    if (worthTryingAnother(status)) return { busy: status };
    throw new VisionError(HTTP.badGateway, 'the picture-reading service refused the request');
  }

  /** Asks one model, without the schema if it refuses that. */
  private async send(model: string, { messages, format, signal }: Question): Promise<Response> {
    const schema = format && !this.refusesSchema.has(model) ? { response_format: format } : undefined;
    const res = await this.post({ model, messages, ...schema }, signal);
    if (!schema || res.status !== HTTP.badRequest) return res;
    await res.body?.cancel();
    this.refusesSchema.add(model);
    return this.post({ model, messages }, signal);
  }

  /** The request itself. It ends with the caller's signal, or when the model takes too long. */
  private post(body: object, signal?: AbortSignal): Promise<Response> {
    signal?.throwIfAborted();
    const limit = AbortSignal.timeout(this.options.timeoutMs);
    return this.options.fetchImpl(GEMINI.url, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: this.authorization() },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, limit]) : limit,
    });
  }
}

/** Gemini as the pipeline calls it. The caller's signal stops all attempts, and the wait between rounds. */
export function geminiModel(apiKey: string, options: Partial<GeminiOptions> = {}): ModelCall {
  const client = new GeminiClient(apiKey, { ...DEFAULTS, ...options });
  return (messages, format, signal) => client.answer({ messages, format, signal });
}
