// The Express app: security headers, rate limits, CORS, the API routes
// (/api/health, /api/rooms, /api/multi, /api/vision) and the error handler.
// local.ts serves it in development; on Vercel the bundled copy runs as one
// serverless function (api/index.js).
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { ROOM_ERRORS } from '@gomoku/shared/room';
import { roomsRouter } from './rooms.ts';
import { modelFromEnv, paidOnlyRegion, visionRouter } from './vision.ts';
import { deployEnv } from './log.ts';
import { multiRoomsRouter } from './multirooms.ts';
import type { VisionConfig } from './vision.ts';
import { defaultStore, MongoStore } from './store.ts';
import type { RoomStore } from './store.ts';
import { RATE_RULES, RateLimiter, limit, securityHeaders, shutOut } from './security.ts';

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
) {
  const app = express();
  // do not advertise the framework
  app.disable('x-powered-by');
  app.use(securityHeaders);
  const limiter = new RateLimiter(clock);
  app.use('/api', limit(limiter, RATE_RULES.all));
  // Browsers may call the API only from the site itself. The local development
  // origins are allowed everywhere except on the real site.
  const origins =
    deployEnv() === 'production' ? [] : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173'];
  if (process.env.CLIENT_ORIGIN) origins.push(...process.env.CLIENT_ORIGIN.split(',').map((s) => s.trim()));
  // maxAge: browsers ask before a room's every request otherwise, and rooms ask once a second.
  app.use(cors({ origin: origins, maxAge: 600 }));
  app.use((req, res, next) => {
    if (shutOut(req)) res.status(451).json({ error: 'this site is only open in Thailand for now' });
    else next();
  });
  // Pictures are large, so the vision route gets its own body limit, ahead of the small
  // default. Its rate limit comes first, so a refused request is never read in full.
  app.use('/api/vision', limit(limiter, RATE_RULES.vision), express.json({ limit: '8mb' }), visionRouter(getVision));
  app.use(express.json({ limit: '10kb' }));
  app.get('/api/health', (_req, res) => {
    const vision = getVision();
    // Reports configuration only. An actual room operation verifies DB access.
    res.json({
      ok: true,
      store: !store ? 'disabled' : store instanceof MongoStore ? 'mongodb' : 'memory',
      env: deployEnv(),
      vision: vision.kind,
      visionModels: vision.models,
      ...(paidOnlyRegion(_req, process.env, vision.kind) ? { visionRestricted: true } : {}),
      ...(!store ? { warning: 'Online rooms are disabled or missing their database configuration' } : {}),
    });
  });
  if (store) {
    app.use('/api/rooms', roomsRouter(store, clock, limiter));
    app.use('/api/multi', multiRoomsRouter(store, clock, limiter));
  } else {
    app.use(['/api/rooms', '/api/multi'], (_req, res) =>
      res.status(ROOM_ERRORS.disabled.status).json(ROOM_ERRORS.disabled.body),
    );
  }
  app.use((_req, res) => res.status(404).json({ error: 'not found' }));
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    // Errors from the JSON body reader carry the raw request body, which can be a
    // whole picture: answer them plainly and never print them.
    const { type, status = 500 } = (err ?? {}) as { type?: string; status?: number };
    if (type === 'entity.too.large') return res.status(413).json({ error: 'request is too large' });
    if (type === 'entity.parse.failed') return res.status(400).json({ error: 'request body is not valid JSON' });
    // a broken address, or a body in an encoding nobody knows: the client's mistake too
    if (status >= 400 && status < 500) return res.status(status).json({ error: 'bad request' });
    console.error('API request failed', _req.method, 500);
    res.status(500).json({ error: 'server error' });
  });
  return app;
}

/** The app with the real store, clock and model, as served locally and on Vercel. */
export default createApp();
