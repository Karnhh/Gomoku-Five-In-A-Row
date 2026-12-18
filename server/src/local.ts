// Local development only: serves the app from app.ts on PORT (default 3000).
// On Vercel the bundled app runs instead, through api/index.js.
import app from './app.ts';
import { defaultStore, MongoStore } from './store.ts';

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  const store = defaultStore();
  const where = !store
    ? 'disabled (check ROOMS_DISABLED and MONGODB_DB_DEV)'
    : store instanceof MongoStore
      ? 'MongoDB'
      : 'memory (rooms vanish on restart)';
  console.log(`API on http://localhost:${port} · room storage: ${where}`);
});
