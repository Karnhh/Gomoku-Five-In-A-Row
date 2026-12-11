// Local development only: serves the app from app.ts on PORT (default 3000).
// On Vercel the bundled app runs instead, through api/index.js.
import app from './app.ts';

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  const where = process.env.MONGODB_URI ? 'MongoDB' : 'memory (no MONGODB_URI set; rooms vanish on restart)';
  console.log(`API on http://localhost:${port} · rooms stored in ${where}`);
});
