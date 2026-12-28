/** Only public, fixed messages belong here. Provider bodies and thrown errors may contain user data. */
export class VisionError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
