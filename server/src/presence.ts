// Player presence affects turn order. Spectator presence affects the count only.
import { hashToken } from './security.ts';
import type { LiveRoom, RoomStore } from './store.ts';

/** What a browser-chosen seat key must look like: the same shape as a server-made token. */
export const CLIENT_KEY = /^[0-9a-f]{32}$/;

const POLL_WRITE_MS = 2000;

/** Update the caller's snapshot only for a poll that actually reached this game. */
export async function trackPlayer(store: RoomStore, room: LiveRoom, seat: number, now: number) {
  const seen: Record<number, number> = room.seen;
  if (now - seen[seat] <= POLL_WRITE_MS || !(await store.touch(room, seat, now))) return;
  seen[seat] = now;
  room.pollVersion = (room.pollVersion ?? 0) + 1;
}

/** Spectators counted per room at most; more can watch, but are not added to the stored list. */
export const MAX_WATCHERS = 100;

/**
 * The change to a room's spectator list for one spectator poll, or null when
 * nothing needs writing. Spectators are kept under a hash of their browser key,
 * and anyone gone for a minute is dropped.
 */
export function spectatorPoll(
  watchers: Record<string, number> | undefined,
  key: string,
  now: number,
): { id: string; stale: string[]; next: Record<string, number> } | null {
  const all = watchers ?? {};
  const id = hashToken(key);
  const last = all[id];
  if (last !== undefined && now - last <= POLL_WRITE_MS) return null;
  const stale = Object.keys(all).filter((k) => k !== id && now - all[k] > 60_000);
  if (!(id in all) && Object.keys(all).length - stale.length >= MAX_WATCHERS) return null;
  const next = { ...all, [id]: now };
  for (const k of stale) delete next[k];
  return { id, stale, next };
}

/** Apply the same spectator limit and expiry policy in either room collection. */
export async function trackSpectator(
  store: RoomStore,
  room: LiveRoom,
  key: string | undefined,
  now: number,
): Promise<void> {
  if (!key || !CLIENT_KEY.test(key)) return;
  const poll = spectatorPoll(room.watchers, key, now);
  if (poll && (await store.watch(room, poll.id, now, poll.stale))) room.watchers = poll.next;
}
