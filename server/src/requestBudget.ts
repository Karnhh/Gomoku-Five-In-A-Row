// A limit on the requests that an experiment sends to a paid or rationed service. It counts where they leave: one
// question to the model can take several of them, when a model is busy and the next one is asked, or asked again.

/** Thrown instead of sending a request beyond the limit. */
export class OutOfRequests extends Error {}

/** So many requests and no more. */
export class RequestBudget {
  private count = 0;
  private readonly most: number;
  private readonly spent = new AbortController();

  constructor(most: number) {
    this.most = most;
  }

  /** How many have been sent. */
  get sent(): number {
    return this.count;
  }

  /** Aborted once a request was refused, so that nobody takes the refusal for a busy model and tries another one. */
  get signal(): AbortSignal {
    return this.spent.signal;
  }

  /** Counts a request that is about to be sent, or refuses it. */
  spend(): void {
    if (this.count >= this.most) {
      const refusal = new OutOfRequests(`stopped: ${this.most} requests have been sent`);
      this.spent.abort(refusal);
      throw refusal;
    }
    this.count++;
  }

  /** fetch() within the budget. */
  readonly fetch = async (...request: Parameters<typeof fetch>): Promise<Response> => {
    this.spend();
    return fetch(...request);
  };
}
