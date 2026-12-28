// Which storage this deployment uses. The real site reads MONGODB_URI and everything else reads
// MONGODB_URI_DEV, so that test data cannot reach the real database.
import { deployEnv } from './deployment.ts';
import { MemoryStore } from './memoryStore.ts';
import { MongoStore } from './mongoStore.ts';
import type { RoomStore } from './store.ts';

const PRODUCTION_DATABASE = 'gomoku';
/** No name for a test database: that of the real site, and those MongoDB keeps for itself. */
const RESERVED_DATABASES: readonly string[] = [PRODUCTION_DATABASE, 'admin', 'local', 'config'];

/**
 * The variable that holds this deployment's MongoDB connection string. The real site
 * (production) reads MONGODB_URI. Everything else (Vercel previews such as the dev branch,
 * `vercel dev`, local runs) reads MONGODB_URI_DEV only, so test data cannot reach the real
 * database even when MONGODB_URI is set for every environment.
 */
export function mongoVar(env: NodeJS.ProcessEnv = process.env): 'MONGODB_URI' | 'MONGODB_URI_DEV' {
  return deployEnv(env) === 'production' ? 'MONGODB_URI' : 'MONGODB_URI_DEV';
}

/** This deployment's connection string (from mongoVar's variable), or undefined if it is unset or blank. */
export function mongoUri(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env[mongoVar(env)]?.trim() || undefined;
}

/** Only use a separate, explicitly named test database. Never silently switch a live deployment. */
export function mongoDatabase(env: NodeJS.ProcessEnv = process.env): string | undefined {
  if (deployEnv(env) === 'production') return PRODUCTION_DATABASE;
  const name = env.MONGODB_DB_DEV?.trim() ?? '';
  const usable = /^[a-z0-9_-]{1,63}$/i.test(name) && !RESERVED_DATABASES.includes(name.toLowerCase());
  return usable ? name : undefined;
}

/** A disabled online service must not prevent offline games or the photo service. */
export function defaultStore(env: NodeJS.ProcessEnv = process.env): RoomStore | null {
  if (env.ROOMS_DISABLED === 'true') return null;
  const uri = mongoUri(env);
  if (!uri) return deployEnv(env) === 'local' && !env.VERCEL ? new MemoryStore() : null;
  const database = mongoDatabase(env);
  return database ? new MongoStore(uri, database) : null;
}

/** Where rooms are kept, in a word, for the health check. */
export function storeName(store: RoomStore | null): 'disabled' | 'mongodb' | 'memory' {
  if (!store) return 'disabled';
  return store instanceof MongoStore ? 'mongodb' : 'memory';
}
