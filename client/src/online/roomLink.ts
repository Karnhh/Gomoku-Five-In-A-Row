// The way of a page to its room: joining, polling, trying again and giving up.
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
  /** proves the seat */
  private key: string;
  /** until the page is left, or the room is gone */
  private isAlive = true;
  /** before that a poll would ask as a stranger */
  private hasJoined = false;
  /** a poll is on its way */
  private isReading = false;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private interval: ReturnType<typeof setInterval> | undefined;

  constructor(code: string, kind: RoomKind<View>, pace: PollPace, page: RoomListener<View>) {
    this.code = code;
    this.kind = kind;
    this.pace = pace;
    this.page = page;
    this.key = seatKey(code);
  }

  /** Goes into the room and stays in touch with it. */
  start(): void {
    for (const event of STIRS) window.addEventListener(event, this.onStir, { capture: true, passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    void this.join();
  }

  /** The page is left: nothing more is asked or told. */
  stop(): void {
    this.isAlive = false;
    for (const event of STIRS) window.removeEventListener(event, this.onStir, { capture: true });
    document.removeEventListener('visibilitychange', this.onVisibility);
    clearTimeout(this.retry);
    clearInterval(this.interval);
  }

  /** Whoever comes back sees the room as it is now, not as it was up to three seconds ago. */
  private readonly onStir = (): void => {
    const now = performance.now();
    const wasSlow = this.pace.isSlow(document.hidden, now);
    this.pace.stirred(now);
    if (wasSlow && this.hasJoined) void this.poll();
  };

  /** The page is looked at again. */
  private readonly onVisibility = (): void => {
    if (document.hidden) return;
    this.pace.stirred(performance.now());
    if (this.hasJoined) void this.poll();
  };

  /** Asks for news if it is time to. */
  private readonly onTick = (): void => {
    if (this.pace.isDue(document.hidden, performance.now())) void this.poll();
  };

  /** Asks for a seat. Without an answer it tries again after a while. */
  private async join(): Promise<void> {
    try {
      const reply = await this.kind.join({ code: this.code, token: this.key });
      if (this.isAlive) this.enter(reply);
    } catch (error) {
      if (!this.isAlive) return;
      if (roomProblem(error) === 'notfound') await this.lookElsewhere();
      else this.fail(error, true);
    }
  }

  /** In the room, with a seat or without one: from now on the page polls. */
  private enter(reply: { token: string } | { spectator: true }): void {
    if ('token' in reply) {
      this.key = reply.token;
      this.page.onSaved(saveToken(this.code, this.key));
    } else {
      // Spectators only need an in-memory key while polling.
      forgetToken(this.code, this.key);
    }
    this.page.onKey(this.key);
    this.hasJoined = true;
    this.interval = setInterval(this.onTick, TICK_MS);
    void this.poll();
  }

  /** Codes are shared. Only two explicit misses mean the room is gone. */
  private async lookElsewhere(): Promise<void> {
    const { path, read } = this.kind.other;
    try {
      await read(this.code, null);
      if (this.isAlive) this.page.onOtherKind(path);
    } catch (error) {
      this.fail(error, true);
    }
  }

  /** Asks for the room as it is now, unless the answer would come at a bad moment. */
  private async poll(): Promise<void> {
    if (!this.isAlive || this.isReading || this.page.isActing()) return;
    this.isReading = true;
    this.pace.asked(performance.now());
    try {
      const room = await this.kind.read(this.code, this.key);
      if (this.isAlive) {
        this.page.onRoom(room);
        this.page.onProblem(null);
      }
    } catch (error) {
      this.fail(error, false);
    } finally {
      this.isReading = false;
    }
  }

  /** Tells the page what went wrong, and gives up if trying again is no use. */
  private fail(error: unknown, whileJoining: boolean): void {
    if (!this.isAlive) return;
    const problem = roomProblem(error);
    this.page.onProblem(problem);
    if (problem === 'network') {
      if (whileJoining) this.retry = setTimeout(() => void this.join(), RETRY_MS);
      return;
    }
    // Stop on a confirmed expiry or explicit shutdown. Disabled rooms may reopen.
    this.isAlive = false;
    clearInterval(this.interval);
    if (problem === 'notfound') forgetToken(this.code, this.key);
  }
}
