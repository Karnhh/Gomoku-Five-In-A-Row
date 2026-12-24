// Owns the browser Worker and settles every search, including cancellation and failure.
import type { Board } from '@gomoku/shared/rules';
import type { SearchOptions, SearchResult } from '@gomoku/ai/game-playing';
import type { EngineReply, EngineRequest } from './protocol.ts';

/** Thinking-time choices (ms) offered wherever the advisor is shown. */
export const THINK_TIMES = [300, 1000, 3000, 10_000, 15_000, 20_000, 30_000] as const;
/** Deepest iteration the advisor will run. */
export const MAX_DEPTH = 20;

type InterruptedSearch = { status: 'cancelled' } | { status: 'failed' };
export type EngineOutcome = { status: 'finished'; result: SearchResult } | InterruptedSearch;

type WorkerPort = Pick<Worker, 'onmessage' | 'onmessageerror' | 'onerror' | 'postMessage' | 'terminate'>;
type Job = { resolve: (outcome: EngineOutcome) => void; onDepth?: (r: SearchResult) => void };

/** Where the page keeps its own copy of the engine, once it has one. */
let copy: string | undefined;

/**
 * Keeps a copy of the engine's file in the page. Every search starts a new worker, and by then a
 * newer version of the site may have replaced the file: the bot would stop in the middle of a game.
 */
export async function keepEngine(file: string): Promise<void> {
  if (copy) return;
  const reply = await fetch(file);
  if (reply.ok && reply.headers.get('content-type')?.includes('javascript'))
    copy = URL.createObjectURL(await reply.blob());
}

function createWorker(): WorkerPort {
  if (copy) return new Worker(copy, { type: 'module' });
  return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
}

/** One worker per client, created on the first search and recreated after a stop. */
export class EngineClient {
  #worker: WorkerPort | null = null;
  #jobs = new Map<number, Job>();
  #nextId = 1;
  #createWorker: () => WorkerPort;

  constructor(create: () => WorkerPort = createWorker) {
    this.#createWorker = create;
  }

  #ensure(): WorkerPort {
    if (this.#worker) return this.#worker;
    const worker = this.#createWorker();
    this.#worker = worker;
    worker.onmessage = ({ data }: MessageEvent<EngineReply>) => {
      if (this.#worker !== worker) return;
      const job = this.#jobs.get(data.id);
      if (!job) return;
      if (data.done) {
        this.#jobs.delete(data.id);
        job.resolve({ status: 'finished', result: data.result });
      } else {
        job.onDepth?.(data.result);
      }
    };
    const fail = () => {
      if (this.#worker === worker) this.#stop({ status: 'failed' });
    };
    worker.onerror = fail;
    worker.onmessageerror = fail;
    return worker;
  }

  /** Searches queue in this client's worker. More than two players use the 3–8 player engine. */
  run(
    board: Board,
    turn: number,
    options: Partial<SearchOptions>,
    onDepth?: (r: SearchResult) => void,
    players = 2,
    out: readonly number[] = [],
  ): Promise<EngineOutcome> {
    const id = this.#nextId++;
    const request: EngineRequest = { id, board: Array.from(board), turn, players, out: [...out], options };
    return new Promise((resolve) => {
      this.#jobs.set(id, { resolve, onDepth });
      try {
        this.#ensure().postMessage(request);
      } catch {
        this.#stop({ status: 'failed' });
      }
    });
  }

  /** Stop the worker and resolve every queued search as cancelled. */
  cancel(): void {
    this.#stop({ status: 'cancelled' });
  }

  #stop(outcome: InterruptedSearch): void {
    const worker = this.#worker;
    this.#worker = null;
    if (worker) {
      worker.onmessage = null;
      worker.onmessageerror = null;
      worker.onerror = null;
      worker.terminate();
    }
    for (const job of this.#jobs.values()) job.resolve(outcome);
    this.#jobs.clear();
  }
}
