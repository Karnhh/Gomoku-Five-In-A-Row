// Defences that apply to every route: security headers, request-rate limits,
// and how secrets (seat tokens) are stored and compared.
//
//   - Seat tokens are stored as SHA-256 hashes, so a copy of the database does
//     not hand out anyone's seat, and they are compared in constant time.
//   - Rate limits stop guessing room codes, flooding the API with rooms, and
//     using up the picture-reading quota. A client is told apart by its IP
//     address, scrambled with a random key that exists only in this process's
//     memory: the address itself is never kept, logged or stored.

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIPv6 } from 'node:net';
import type { NextFunction, Request, Response } from 'express';

// ---------- seat tokens ----------

/** What is stored for a seat token: its SHA-256 hash, in hex. */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

/** Constant-time string comparison (false at once only if the lengths differ, which says nothing secret). */
export function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Does `token` open the seat whose stored value is `stored`? Stored values are
 * hashes (64 hex characters); rooms created before hashing was added still
 * hold the token itself (32 hex characters) until they expire, so both match.
 */
export function tokenMatches(stored: string, token: string | undefined): boolean {
  if (!stored || !token) return false;
  return stored.length === 64 ? sameSecret(stored, hashToken(token)) : sameSecret(stored, token);
}

// ---------- countries the site stays out of ----------

/**
 * Countries where the site does not open: the law there asks for a license, a rating or a registration that
 * a free student project does not have, or may ask for it, or the host may not serve the country. README.md
 * has the reasons and sources. client/vercel.json shuts the pages there; this shuts the API.
 */
const CLOSED_COUNTRIES = ['BR', 'CN', 'CU', 'ID', 'IR', 'KP', 'KR', 'TR', 'TW', 'VN'];

/** Reads the country Vercel tells from the connection. It is used for this answer only and not kept. */
export function shutOut(req: Request, env: NodeJS.ProcessEnv = process.env): boolean {
  return !!env.VERCEL && CLOSED_COUNTRIES.includes((req.header('x-vercel-ip-country') ?? '').trim().toUpperCase());
}

// ---------- telling clients apart without keeping their address ----------

/** Random per process, so the scrambled addresses cannot be turned back or matched across restarts. */
const CLIENT_SALT = randomBytes(32);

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

/**
 * The part of an address that stands for one client. A home, a school or a phone holds a whole IPv6
 * network (/64) and may take a new address from it for every request, so the network is what counts.
 */
export function clientNetwork(address: string): string {
  if (!isIPv6(address)) return address;
  const ipv4 = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (ipv4) return ipv4[1];
  const [left, right] = address.split('::').map((side) => (side ? side.split(':') : []));
  const zeros = right ? Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0') : [];
  const groups = [...left, ...zeros, ...(right ?? [])];
  return groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(':');
}

/** A scrambled, process-local id for the client: enough to count its requests, useless for anything else. */
export const clientId = (req: Request): string =>
  createHmac('sha256', CLIENT_SALT)
    .update(clientNetwork(clientAddress(req)))
    .digest('base64url')
    .slice(0, 22);

// ---------- rate limits ----------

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
  all: { name: 'all', windowMs: 60_000, max: 20_000 },
  /** creating rooms (both kinds) */
  create: { name: 'create', windowMs: 10 * 60_000, max: 300 },
  /** looking up a room code that does not exist: stops guessing codes (a full scan would take months) */
  miss: { name: 'miss', windowMs: 60_000, max: 120 },
  /** reading a picture: each one costs model quota */
  vision: { name: 'vision', windowMs: 10 * 60_000, max: 20 },
} satisfies Record<string, RateRule>;

/**
 * Fixed-window counters kept in memory. On a serverless host each running
 * instance counts on its own, so this is a first line of defence; a platform
 * firewall (such as Vercel's) can add a shared limit in front of it.
 */
export class RateLimiter {
  private hits = new Map<string, { end: number; count: number }>();
  private clock: () => number;
  private nextSweep = 0;

  constructor(clock: () => number = Date.now) {
    this.clock = clock;
  }

  /** Count one request; returns the ms to wait if the client is over the limit, else 0. */
  take(rule: RateRule, client: string): number {
    const now = this.clock();
    const key = `${rule.name}:${client}`;
    let entry = this.hits.get(key);
    if (!entry || now >= entry.end) {
      entry = { end: now + rule.windowMs, count: 0 };
      this.hits.set(key, entry);
    }
    entry.count++;
    if (this.hits.size > 20_000 && now >= this.nextSweep) this.sweep(now);
    return entry.count > rule.max ? entry.end - now : 0;
  }

  /** Has the client already used up this limit (without counting a request)? */
  over(rule: RateRule, client: string): number {
    const entry = this.hits.get(`${rule.name}:${client}`);
    const now = this.clock();
    if (!entry || now >= entry.end) return 0;
    return entry.count >= rule.max ? entry.end - now : 0;
  }

  /** Forget windows that have ended, so memory stays bounded; not at every request, which a flood would make costly. */
  private sweep(now: number): void {
    for (const [key, entry] of this.hits) if (now >= entry.end) this.hits.delete(key);
    this.nextSweep = now + 10_000;
  }
}

/** Answer 429 with a Retry-After header. */
export function tooMany(res: Response, waitMs: number): Response {
  res.set('Retry-After', String(Math.max(1, Math.ceil(waitMs / 1000))));
  return res.status(429).json({ error: 'too many requests, try again shortly' });
}

/** Middleware that counts every request against `rule`. */
export const limit =
  (limiter: RateLimiter, rule: RateRule) =>
  (req: Request, res: Response, next: NextFunction): unknown => {
    const wait = limiter.take(rule, clientId(req));
    return wait ? tooMany(res, wait) : next();
  };

// ---------- headers ----------

/**
 * Headers for an API that only ever answers JSON: nothing on it may run as a
 * page, be framed, be sniffed as another type, be cached, or leak a referrer.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.set({
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  });
  if (process.env.VERCEL) res.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  next();
}
