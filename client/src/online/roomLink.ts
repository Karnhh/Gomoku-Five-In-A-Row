import { SECOND_MS } from '@gomoku/shared/time';
import { TICK_MS } from './pollPace.ts';
import type { PacedRoom, PollPace } from './pollPace.ts';
import type { RoomKind, RoomPath } from './roomKinds.ts';
import { roomProblem } from './roomTransport.ts';
import type { RoomProblem } from './roomTransport.ts';
import { forgetToken, saveToken, seatKey } from './seat.ts';

/** Signs that somebody is at the page. */
const STIRS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'focus'];
/** How long to wait before trying once more to get into the room. */
const RETRY_MS = 2 * SECOND_MS;

/** What the page wants to hear. */
export interface RoomListener<View> {
  /** the room as it is now */
  onRoom: (room: View) => void;
  /** null: the server has answered again */
  onProblem: (problem: RoomProblem | null) => void;
  /** the key to act with; `saved` is false if a reload would lose it */
  onKey: (key: string) => void;
  onSaved: (saved: boolean) => void;
  /** the code belongs to the other kind of room */
  onOtherKind: (path: RoomPath) => void;
  /** a request of the player is on its way, and its answer will be newer than that of a poll */
  isActing: () => boolean;
}

/** Keeps a page in touch with its room: takes the seat, then asks for news until the page is left. */
export class RoomLink<View extends PacedRoom> {
  private readonly code: string;
  private readonly kind: RoomKind<View>;
  private readonly pace: PollPace;
  private readonly page: RoomListener<View>;
  private key: string;
  private alive = true;
  /** before that a poll would ask as a stranger */
  private joined = false;
  private reading = false;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private interval: ReturnType<typeof setInterval> | undefined;

  constructor(code: string, kind: RoomKind<View>, pace: PollPace, page: RoomListener<View>) {
    this.code = code;
    this.kind = kind;
    this.pace = pace;
    this.page = page;
    this.key = seatKey(code);
  }

  start(): void {
    for (const event of STIRS) window.addEventListener(event, this.onStir, { capture: true, passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    void this.join();
  }

  stop(): void {
    this.alive = false;
    for (const event of STIRS) window.removeEventListener(event, this.onStir, { capture: true });
    document.removeEventListener('visibilitychange', this.onVisibility);
    clearTimeout(this.retry);
    clearInterval(this.interval);
  }

  /** Whoever comes back sees the room as it is now, not as it was up to three seconds ago. */
  private readonly onStir = (): void => {
    const now = performance.now();
    const wasSlow = this.pace.slow(document.hidden, now);
    this.pace.stirred(now);
    if (wasSlow && this.joined) void this.poll();
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) return;
    this.pace.stirred(performance.now());
    if (this.joined) void this.poll();
  };

  private readonly onTick = (): void => {
    if (this.pace.due(document.hidden, performance.now())) void this.poll();
  };

  private async join(): Promise<void> {
    try {
      const reply = await this.kind.join({ code: this.code, token: this.key });
      if (this.alive) this.enter(reply);
    } catch (error) {
      if (!this.alive) return;
      if (roomProblem(error) === 'notfound') await this.lookElsewhere();
      else this.fail(error, true);
    }
  }

  private enter(reply: { token: string } | { spectator: true }): void {
    if ('token' in reply) {
      this.key = reply.token;
      this.page.onSaved(saveToken(this.code, this.key));
    } else {
      // Spectators only need an in-memory key while polling.
      forgetToken(this.code, this.key);
    }
    this.page.onKey(this.key);
    this.joined = true;
    this.interval = setInterval(this.onTick, TICK_MS);
    void this.poll();
  }

  /** Codes are shared. Only two explicit misses mean the room is gone. */
  private async lookElsewhere(): Promise<void> {
    const { path, read } = this.kind.other;
    try {
      await read(this.code, null);
      if (this.alive) this.page.onOtherKind(path);
    } catch (error) {
      this.fail(error, true);
    }
  }

  private async poll(): Promise<void> {
    if (!this.alive || this.reading || this.page.isActing()) return;
    this.reading = true;
    this.pace.asked(performance.now());
    try {
      const room = await this.kind.read(this.code, this.key);
      if (this.alive) {
        this.page.onRoom(room);
        this.page.onProblem(null);
      }
    } catch (error) {
      this.fail(error, false);
    } finally {
      this.reading = false;
    }
  }

  private fail(error: unknown, whileJoining: boolean): void {
    if (!this.alive) return;
    const problem = roomProblem(error);
    this.page.onProblem(problem);
    if (problem === 'network') {
      if (whileJoining) this.retry = setTimeout(() => void this.join(), RETRY_MS);
      return;
    }
    // Stop on a confirmed expiry or explicit shutdown. Disabled rooms may reopen.
    this.alive = false;
    clearInterval(this.interval);
    if (problem === 'notfound') forgetToken(this.code, this.key);
  }
}
