// Vite build settings for the client. The engine worker is built as an ES module,
// and the built page gets a Content Security Policy naming exactly what it may load.
import { defineConfig, loadEnv } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Adds a Content Security Policy to the built index.html. If an attacker ever
 * managed to slip markup into a page (or a library had a hole nobody knows of
 * yet), the browser would still refuse to run scripts from anywhere but this
 * site, or to send data anywhere but the API. Only for builds: the development
 * server injects inline scripts of its own. Framing is refused by a header (see
 * vercel.json), since a <meta> policy cannot do that.
 */
function contentSecurityPolicy(apiUrl: string): Plugin {
  const api = new URL(apiUrl).origin;
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "worker-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    // pictures chosen for import are shown from blob: URLs and drawn as data: URLs
    "img-src 'self' data: blob:",
    `connect-src 'self' ${api}`,
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(api.startsWith('https:') ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
    ],
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), contentSecurityPolicy(env.VITE_API_URL || 'http://localhost:3000')],
    worker: { format: 'es' },
    build: {
      // fonts always stay files, so the policy's font-src 'self' covers them (Vite would inline the smallest as data: URLs)
      assetsInlineLimit: (file: string) => (/\.woff2?$/.test(file) ? false : undefined),
    },
  };
});
