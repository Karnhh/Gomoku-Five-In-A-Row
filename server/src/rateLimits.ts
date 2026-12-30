// Rate limits stop guessing room codes, flooding the API with rooms, and using up the picture-reading
// quota. A client is told apart by its IP address, scrambled with a random key that exists only in this
// process's memory: the address itself is never kept, logged or stored.
import { createHmac, randomBytes } from 'node:crypto';
import { isIPv6 } from 'node:net';
import type { NextFunction, Request, Response } from 'express';
import { MINUTE_MS, SECOND_MS } from '@gomoku/shared/time';
import { HTTP } from './status.ts';

/** Random per process, so the scrambled addresses cannot be turned back or matched across restarts. */
const CLIENT_SALT = randomBytes(32);
/** Characters of a client's id: enough to tell clients apart (128 bits). */
const CLIENT_ID_LENGTH = 22;

/**
 * The client's IP address as the platform reports it. On Vercel the edge sets
 * x-vercel-forwarded-for and a client cannot forge it; anywhere else forwarded
 * headers are ignored, since any client could send them.
 */
function clientAddress(req: Request): string {
  if (process.env.VERCEL) {
    const forwarded = req.header('x-vercel-forwarded-for') ?? req.header('x-real-ip');
    if (forwarded) return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

/** An IPv6 address has eight groups; the first four name the network. */
const IPV6_GROUPS = 8;
const NETWORK_GROUPS = 4;
const HEX = 16;

/** The eight groups of an IPv6 address, with the zeros that `::` leaves out. */
function ipv6Groups(address: string): string[] {
  const [left, right] = address.split('::').map((side) => (side ? side.split(':') : []));
  if (!right) return left;
  const zeros = Array<string>(Math.max(0, IPV6_GROUPS - left.length - right.length)).fill('0');
  return [...left, ...zeros, ...right];
}

/**
 * The part of an address that stands for one client. A home, a school or a phone holds a whole IPv6
 * network (/64) and may take a new address from it for every request, so the network is what counts.
 */
export function clientNetwork(address: string): string {
  if (!isIPv6(address)) return address;
  const ipv4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (ipv4) return ipv4[1];
  return ipv6Groups(address)
    .slice(0, NETWORK_GROUPS)
    .map((group) => parseInt(group, HEX).toString(HEX))
    .join(':');
}

/** A scrambled, process-local id for the client: enough to count its requests, useless for anything else. */
export const clientId = (req: Request): string =>
  createHmac('sha256', CLIENT_SALT)
    .update(clientNetwork(clientAddress(req)))
    .digest('base64url')
    .slice(0, CLIENT_ID_LENGTH);

/** One limit: at most `max` counted requests per client in each window of `windowMs`. */
export interface RateRule {
  name: string;
  windowMs: number;
  max: number;
}

/**
 * The limits used by the app. A whole school network often reaches the server
 * from one address, so they are sized for a few hundred devices behind it:
 * every open room page asks once a second, which is 60 requests a minute each.
 */
export const RATE_RULES = {
  /** every API request: a flood guard, about 300 devices polling at once */
  all: { name: 'all', windowMs: MINUTE_MS, max: 20_000 },
  /** creating rooms (both kinds) */
  create: { name: 'create', windowMs: 10 * MINUTE_MS, max: 300 },
  /** looking up a room code that does not exist: stops guessing codes (a full scan would take months) */
  miss: { name: 'miss', windowMs: MINUTE_MS, max: 120 },
  /** reading a picture: each one costs model quota */
  vision: { name: 'vision', windowMs: 10 * MINUTE_MS, max: 20 },
} satisfies Record<string, RateRule>;

/** Windows kept before those that ended are cleared away, and the time between two clearings. */
const MANY_WINDOWS = 20_000;
const SWEEP_EVERY_MS = 10 * SECOND_MS;

/**
 * Fixed-window counters kept in memory. On a serverless host each running
 * instance counts on its own, so this is a first line of defense; a platform
 * firewall (such as Vercel's) can add a shared limit in front of it.
 */
/** Under which name the requests of one client are counted against one rule. */
const keyOf = (rule: RateRule, client: string): string => `${rule.name}:${client}`;

export class RateLimiter {
  private readonly hits = new Map<string, { end: number; count: number }>();
  private readonly clock: () => number;
  private nextSweep = 0;

  constructor(clock: () => number = Date.now) {
    this.clock = clock;
  }

  /** Count one request; returns the ms to wait if the client is over the limit, else 0. */
  take(rule: RateRule, client: string): number {
    const now = this.clock();
    const key = keyOf(rule, client);
    let entry = this.hits.get(key);
    if (!entry || now >= entry.end) {
      entry = { end: now + rule.windowMs, count: 0 };
      this.hits.set(key, entry);
    }
    entry.count++;
    if (this.hits.size > MANY_WINDOWS && now >= this.nextSweep) this.sweep(now);
    return entry.count > rule.max ? entry.end - now : 0;
  }

  /** The ms to wait if the client has already used up this limit, else 0. Does not count a request. */
  waitFor(rule: RateRule, client: string): number {
    const entry = this.hits.get(keyOf(rule, client));
    const now = this.clock();
    if (!entry || now >= entry.end) return 0;
    return entry.count >= rule.max ? entry.end - now : 0;
  }

  /** Forget windows that have ended, so memory stays bounded; not at every request, which a flood would make costly. */
  private sweep(now: number): void {
    for (const [key, entry] of this.hits) if (now >= entry.end) this.hits.delete(key);
    this.nextSweep = now + SWEEP_EVERY_MS;
  }
}

/** Refuse a request, and say when to come back in a Retry-After header. */
export function tooMany(res: Response, waitMs: number): Response {
  res.set('Retry-After', String(Math.max(1, Math.ceil(waitMs / SECOND_MS))));
  return res.status(HTTP.tooManyRequests).json({ error: 'too many requests, try again shortly' });
}

/** Middleware that counts every request against `rule`. */
export const limit =
  (limiter: RateLimiter, rule: RateRule) =>
  (req: Request, res: Response, next: NextFunction): unknown => {
    const wait = limiter.take(rule, clientId(req));
    return wait ? tooMany(res, wait) : next();
  };
