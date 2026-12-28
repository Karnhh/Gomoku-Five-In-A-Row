/** A request that is given up when it takes too long, or when nobody waits for it any more. */
export class LimitedRequest {
  readonly #controller = new AbortController();
  readonly #timeout: ReturnType<typeof setTimeout>;
  #isLate = false;

  constructor(limitMs: number) {
    this.#timeout = setTimeout(() => {
      this.#isLate = true;
      this.#controller.abort();
    }, limitMs);
  }

  get signal(): AbortSignal {
    return this.#controller.signal;
  }

  /** It took too long. */
  get isLate(): boolean {
    return this.#isLate;
  }

  /** An answer has come. */
  finish(): void {
    clearTimeout(this.#timeout);
  }

  cancel(): void {
    this.finish();
    this.#controller.abort();
  }
}
