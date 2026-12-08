import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { roomsRouter } from './rooms.ts';
import { modelFromEnv, visionRouter } from './vision.ts';
import type { ModelCall } from '@gomoku/ai/neuro-symbolic';
import { defaultStore } from './store.ts';
import type { RoomStore } from './store.ts';

export function createApp(
  store: RoomStore = defaultStore(),
  clock: () => number = Date.now,
  /** the vision model; by default chosen from the environment (Gemini, the mock, or none) */
  getModel: () => ModelCall | null = () => modelFromEnv().model,
) {
  const app = express();
  const origins = ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173'];
  if (process.env.CLIENT_ORIGIN) origins.push(...process.env.CLIENT_ORIGIN.split(',').map((s) => s.trim()));
  app.use(cors({ origin: origins }));
  // pictures are large, so the vision route gets its own body limit, ahead of the small default
  app.use('/api/vision', express.json({ limit: '8mb' }), visionRouter(getModel));
  app.use(express.json({ limit: '10kb' }));
  app.get('/api/health', (_req, res) => {
    const persistent = !!process.env.MONGODB_URI;
    // A serverless function keeps nothing in memory between requests, so on Vercel
    // the in-memory fallback would lose every room. Say so instead of failing quietly.
    const warning = !persistent && process.env.VERCEL
      ? 'MONGODB_URI is not set: rooms are kept in memory and will be lost between requests'
      : undefined;
    res.json({ ok: true, store: persistent ? 'mongodb' : 'memory', vision: modelFromEnv().kind, visionModels: modelFromEnv().models, ...(warning ? { warning } : {}) });
  });
  app.use('/api/rooms', roomsRouter(store, clock));
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    // Errors from the JSON body reader carry the raw request body, which can be a
    // whole picture: answer them plainly and never print them.
    const e = err as { type?: string; stack?: string; message?: string };
    if (e?.type === 'entity.too.large') return res.status(413).json({ error: 'request is too large' });
    if (e?.type === 'entity.parse.failed') return res.status(400).json({ error: 'request body is not valid JSON' });
    console.error(e?.stack ?? e?.message ?? String(err));
    res.status(500).json({ error: 'server error' });
  });
  return app;
}

export default createApp();
