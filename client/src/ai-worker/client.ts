// Owns the browser Worker and settles every search, including cancellation and failure.
import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';
import type { EngineReply, EngineRequest, Question } from './protocol.ts';

/** Thinking-time choices (ms) offered wherever the advisor is shown. */
export const THINK_TIMES = [300, 1000, 3000, 10_000, 15_000, 20_000, 30_000] as const;
/** The one that is chosen at first. */
export const USUAL_THINK_MS = 1000;
/** Deepest iteration the advisor will run. */
export const MAX_DEPTH = 20;

type InterruptedSearch = { status: 'cancelled' } | { status: 'failed' };
/** How a search ended. */
export type EngineOutcome = { status: 'finished'; result: SearchResult } | InterruptedSearch;

type WorkerPort = Pick<Worker, 'onmessage' | 'onmessageerror' | 'onerror' | 'postMessage' | 'terminate'>;
/** A search that somebody waits for. */
interface Job {
  resolve: (outcome: EngineOutcome) => void;
  /** hears of every depth that is finished */
  onDepth?: (result: SearchResult) => void;
}

/** Where the page keeps its own copy of the engine, once it has one. */
let copy: string | undefined;

/**
 * Keeps a copy of the engine's file in the page. Every search starts a new worker, and by then a
 * newer version of the site may have replaced the file: the bot would stop in the middle of a game.
 */
export async function keepEngine(file: string): Promise<void> {
  if (copy) return;
  const reply = await fetch(file);
  if (reply.ok && reply.headers.get('content-type')?.includes('javascript')) {
    copy = URL.createObjectURL(await reply.blob());
  }
}

/** A new engine, from the page's own copy if there is one. */
function createWorker(): WorkerPort {
  if (copy) return new Worker(copy, { type: 'module' });
  return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
}

/** One worker per client, created on the first search and recreated after a stop. */
export class EngineClient {
  private worker: WorkerPort | null = null;
  private readonly jobs = new Map<number, Job>();
  private nextId = 1;
  private readonly createWorker: () => WorkerPort;

  constructor(create: () => WorkerPort = createWorker) {
    this.createWorker = create;
  }

  /** The worker of this client, which is started if there is none. */
  private ensure(): WorkerPort {
    if (this.worker) return this.worker;
    const worker = this.createWorker();
    this.worker = worker;
    worker.onmessage = ({ data }: MessageEvent<EngineReply>) => {
      if (this.worker !== worker) return;
      const job = this.jobs.get(data.id);
      if (!job) return;
      if (data.done) {
        this.jobs.delete(data.id);
        job.resolve({ status: 'finished', result: data.result });
      } else {
        job.onDepth?.(data.result);
      }
    };
    const fail = () => {
      if (this.worker === worker) this.stop({ status: 'failed' });
    };
    worker.onerror = fail;
    worker.onmessageerror = fail;
    return worker;
  }

  /** Searches queue in this client's worker. */
  run(
    question: Question,
    options: Partial<SearchOptions>,
    onDepth?: (result: SearchResult) => void,
  ): Promise<EngineOutcome> {
    const id = this.nextId++;
    const request: EngineRequest = { id, question, options };
    return new Promise((resolve) => {
      this.jobs.set(id, { resolve, onDepth });
      try {
        this.ensure().postMessage(request);
      } catch {
        this.stop({ status: 'failed' });
      }
    });
  }

  /** Stop the worker and resolve every queued search as cancelled. */
  cancel(): void {
    this.stop({ status: 'cancelled' });
  }

  /** Ends the worker, and tells everybody who waits why. */
  private stop(outcome: InterruptedSearch): void {
    const worker = this.worker;
    this.worker = null;
    if (worker) {
      worker.onmessage = null;
      worker.onmessageerror = null;
      worker.onerror = null;
      worker.terminate();
    }
    for (const job of this.jobs.values()) job.resolve(outcome);
    this.jobs.clear();
  }
}
