// Player presence affects turn order. Spectator presence affects the count only.
import { MINUTE_MS, SECOND_MS } from '@gomoku/shared/time';
import type { Act } from './roomResult.ts';
import type { LiveRoom, RoomStore } from './store.ts';
import { hashToken, isClientKey } from './tokens.ts';

/** Pages poll every second; one write in this time is enough to count as online. */
const POLL_WRITE_MS = 2 * SECOND_MS;

/** The room as stored after a poll that actually reached this game. A poll that was not written changes nothing. */
export async function trackPlayer<R extends LiveRoom>(store: RoomStore, room: R, { seat, now }: Act): Promise<R> {
  const seen: Readonly<Record<number, number>> = room.seen;
  if (now - seen[seat] <= POLL_WRITE_MS || !(await store.touch(room, { seat, now }))) return room;
  const seenAfter = Object.assign(structuredClone(room.seen), { [seat]: now });
  return { ...room, seen: seenAfter, pollVersion: (room.pollVersion ?? 0) + 1 };
}

/** Spectators counted per room at most; more can watch, but are not added to the stored list. */
export const MAX_WATCHERS = 100;
/** A spectator who has not polled for this long is taken off the list. */
const GONE_MS = MINUTE_MS;

type Watchers = Record<string, number>;

/** One spectator's poll: who it was, whom to forget, and the list after both. */
interface SpectatorPoll {
  id: string;
  stale: string[];
  next: Watchers;
}

/**
 * The change to a room's spectator list for one spectator poll, or null when
 * nothing needs writing. Spectators are kept under a hash of their browser key,
 * and anyone gone for a minute is dropped.
 */
export function spectatorPoll(watchers: Watchers | undefined, key: string, now: number): SpectatorPoll | null {
  const all = watchers ?? {};
  const id = hashToken(key);
  const known = id in all;
  if (known && now - all[id] <= POLL_WRITE_MS) return null;
  const isGone = (at: number) => now - at > GONE_MS;
  const others = Object.entries(all).filter(([other]) => other !== id);
  const here = others.filter(([, at]) => !isGone(at));
  if (!known && here.length >= MAX_WATCHERS) return null;
  const stale = others.filter(([, at]) => isGone(at)).map(([other]) => other);
  return { id, stale, next: { ...Object.fromEntries(here), [id]: now } };
}

/** The room with this spectator counted. The same limit and expiry apply in both kinds of room. */
export async function trackSpectator<R extends LiveRoom>(
  store: RoomStore,
  room: R,
  { key, now }: { key: string | undefined; now: number },
): Promise<R> {
  if (!isClientKey(key)) return room;
  const poll = spectatorPoll(room.watchers, key, now);
  if (!poll || !(await store.watch(room, { key: poll.id, now, drop: poll.stale }))) return room;
  return { ...room, watchers: poll.next };
}
