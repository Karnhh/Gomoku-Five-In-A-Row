/** A request that is given up when it takes too long, or when nobody waits for it any more. */
export class LimitedRequest {
  private readonly controller = new AbortController();
  private readonly timeout: ReturnType<typeof setTimeout>;
  private hasTimedOut = false;

  constructor(limitMs: number) {
    this.timeout = setTimeout(() => {
      this.hasTimedOut = true;
      this.controller.abort();
    }, limitMs);
  }

  get signal(): AbortSignal {
    return this.controller.signal;
  }

  /** It took too long. */
  get isLate(): boolean {
    return this.hasTimedOut;
  }

  /** An answer has come. */
  finish(): void {
    clearTimeout(this.timeout);
  }

  cancel(): void {
    this.finish();
    this.controller.abort();
  }
}
