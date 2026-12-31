// Local development only: serves the app from app.ts on PORT (default 3000).
// On Vercel the bundled app runs instead, through api/index.js.
import app from './app.ts';
import { defaultStore, storeName } from './defaultStore.ts';

const DEFAULT_PORT = 3000;
const STORAGE = {
  disabled: 'disabled (check ROOMS_DISABLED and MONGODB_DB_DEV)',
  mongodb: 'MongoDB',
  memory: 'memory (rooms vanish on restart)',
};

const port = Number(process.env.PORT ?? DEFAULT_PORT);
app.listen(port, () => {
  console.log(`API on http://localhost:${port} · room storage: ${STORAGE[storeName(defaultStore())]}`);
});
