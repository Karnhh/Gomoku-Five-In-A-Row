// The Express app: security headers, rate limits, CORS, the API routes
// (/api/health, /api/rooms, /api/multi, /api/vision) and the error handler.
// local.ts serves it in development; on Vercel the bundled copy runs as one
// serverless function (api/index.js).
import cors from 'cors';
import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import { ROOM_ERRORS } from '@gomoku/shared/room';
import { defaultStore, storeName } from './defaultStore.ts';
import { deployEnv } from './deployment.ts';
import { MULTI_ROOMS } from './multirooms.ts';
import { RATE_RULES, RateLimiter, limit } from './rateLimits.ts';
import { paidOnlyRegion } from './regions.ts';
import { RoomRoutes } from './roomRoutes.ts';
import { TWO_PLAYER_ROOMS } from './rooms.ts';
import { securityHeaders, shutOut } from './security.ts';
import { HTTP } from './status.ts';
import type { RoomStore } from './store.ts';
import { visionRouter } from './vision.ts';
import { modelFromEnv } from './visionModel.ts';
import type { VisionConfig } from './visionModel.ts';

const DEVELOPMENT_ORIGINS = ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173'];
/** Browsers ask before a room's every request otherwise, and rooms ask once a second. */
const CORS_CACHE_S = 600;
/** Pictures are large; everything else fits into a hundredth of that. */
const PICTURE_LIMIT = '8mb';
const BODY_LIMIT = '10kb';

/**
 * Browsers may call the API only from the site itself. The local development
 * origins are allowed everywhere except on the real site.
 */
function allowedOrigins(): string[] {
  const own = process.env.CLIENT_ORIGIN?.split(',').map((origin) => origin.trim()) ?? [];
  return deployEnv() === 'production' ? own : [...DEVELOPMENT_ORIGINS, ...own];
}

/** Middleware that answers nobody outside the country where the site is open. */
function refuseShutOut(req: Request, res: Response, next: NextFunction): void {
  if (shutOut(req)) res.status(HTTP.unavailableHere).json({ error: 'this site is only open in Thailand for now' });
  else next();
}

/** Reports configuration only. An actual room operation verifies DB access. */
const health = (store: RoomStore | null, getVision: () => VisionConfig) => (req: Request, res: Response) => {
  const { kind, models } = getVision();
  res.json({
    ok: true,
    store: storeName(store),
    env: deployEnv(),
    vision: kind,
    visionModels: models,
    ...(paidOnlyRegion(req, kind) && { visionRestricted: true }),
    ...(!store && { warning: 'Online rooms are disabled or missing their database configuration' }),
  });
};

/**
 * Errors from the JSON body reader carry the raw request body, which can be a
 * whole picture: answer them plainly and never print them.
 */
function plainError(err: unknown, req: Request, res: Response, _next: NextFunction): unknown {
  const { type, status = HTTP.serverError } = (err ?? {}) as { type?: string; status?: number };
  if (type === 'entity.too.large') return res.status(HTTP.tooLarge).json({ error: 'request is too large' });
  if (type === 'entity.parse.failed') {
    return res.status(HTTP.badRequest).json({ error: 'request body is not valid JSON' });
  }
  // a broken address, or a body in an encoding nobody knows: the client's mistake too
  if (status >= HTTP.badRequest && status < HTTP.serverError) return res.status(status).json({ error: 'bad request' });
  console.error('API request failed', req.method, HTTP.serverError);
  return res.status(HTTP.serverError).json({ error: 'server error' });
}

/**
 * Builds the app. The defaults are the real ones; tests pass an in-memory
 * store, a fake clock and a scripted vision model instead.
 */
export function createApp(
  /** where rooms and logs are kept; by default MongoDB if this deployment's connection string is set, else memory */
  store: RoomStore | null = defaultStore(),
  /** current time in ms; replaced by a fake clock in tests */
  clock: () => number = Date.now,
  /** the vision model; by default chosen from the environment (Gemini, the mock, or none) */
  getVision: () => VisionConfig = modelFromEnv,
): Express {
  const app = express();
  const limiter = new RateLimiter(clock);
  // do not advertise the framework
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use('/api', limit(limiter, RATE_RULES.all));
  app.use(cors({ origin: allowedOrigins(), maxAge: CORS_CACHE_S }));
  app.use(refuseShutOut);
  // The vision route gets its own body limit, ahead of the small default. Its rate limit
  // comes first, so a refused request is never read in full.
  app.use(
    '/api/vision',
    limit(limiter, RATE_RULES.vision),
    express.json({ limit: PICTURE_LIMIT }),
    visionRouter(getVision),
  );
  app.use(express.json({ limit: BODY_LIMIT }));
  app.get('/api/health', health(store, getVision));
  if (store) {
    const services = { store, clock, limiter };
    app.use('/api/rooms', new RoomRoutes(TWO_PLAYER_ROOMS, services).router());
    app.use('/api/multi', new RoomRoutes(MULTI_ROOMS, services).router());
  } else {
    const { status, body } = ROOM_ERRORS.disabled;
    app.use(['/api/rooms', '/api/multi'], (_req, res) => res.status(status).json(body));
  }
  app.use((_req, res) => res.status(HTTP.notFound).json({ error: 'not found' }));
  app.use(plainError);
  return app;
}

/** The app with the real store, clock and model, as served locally and on Vercel. */
export default createApp();
