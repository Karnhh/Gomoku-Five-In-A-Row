// Local development only: serves the app from app.ts on PORT (default 3000).
// On Vercel the bundled app runs instead, through api/index.js.
import app from './app.ts';
import { mongoUri, mongoVar } from './store.ts';

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  // a local run reads MONGODB_URI_DEV, never the real site's MONGODB_URI
  const where = mongoUri() ? `MongoDB (${mongoVar()})` : `memory (no ${mongoVar()} set; rooms vanish on restart)`;
  console.log(`API on http://localhost:${port} · rooms stored in ${where}`);
});
