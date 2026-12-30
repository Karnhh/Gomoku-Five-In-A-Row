// Defenses that apply to every route: where the site is open, and security headers. Rate limits are in
// rateLimits.ts, seat tokens in tokens.ts.
import type { NextFunction, Request, Response } from 'express';
import { DAY_MS, SECOND_MS } from '@gomoku/shared/time';

/** The country Vercel tells from the connection, or '' if unknown. It is used for one answer only and not kept. */
export const countryOf = (req: Request): string => (req.header('x-vercel-ip-country') ?? '').trim().toUpperCase();

/**
 * The site opens in this country only, for now: README.md says why. client/vercel.json shuts the pages
 * everywhere else, this shuts the API.
 */
const OPEN_COUNTRY = 'TH';

/** True for a request from a country where the site is closed. Elsewhere than on Vercel anyone could send the header. */
export const shutOut = (req: Request, env: NodeJS.ProcessEnv = process.env): boolean =>
  !!env.VERCEL && countryOf(req) !== OPEN_COUNTRY;

/** How long browsers remember to come over HTTPS only: two years, in seconds. */
const HTTPS_ONLY_S = (2 * 365 * DAY_MS) / SECOND_MS;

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
  if (process.env.VERCEL) res.set('Strict-Transport-Security', `max-age=${HTTPS_ONLY_S}; includeSubDomains`);
  next();
}
