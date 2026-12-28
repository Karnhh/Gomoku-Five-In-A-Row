// Runs the bundled app the way Vercel does: import api/index.js and hand it requests.
// Use it to check a bundle before deploying:  npm run bundle && npm start
import { createServer } from 'node:http';
import handler from '../api/index.js';

const DEFAULT_PORT = 3001;
const port = Number(process.env.PORT ?? DEFAULT_PORT);
createServer(handler).listen(port, () => console.log(`bundled API on http://localhost:${port}`));
