// What the built pages may load, and from where.
import type { Plugin } from 'vite';

/**
 * Adds a Content Security Policy to the built index.html. If an attacker ever
 * managed to slip markup into a page (or a library had a hole nobody knows of
 * yet), the browser would still refuse to run scripts from anywhere but this
 * site, or to send data anywhere but the API. Only for builds: the development
 * server injects inline scripts of its own. Framing is refused by a header (see
 * vercel.json), since a <meta> policy cannot do that.
 */
export function contentSecurityPolicy(apiUrl: string): Plugin {
  const api = apiUrl ? new URL(apiUrl).origin : '';
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    // blob: is the page's own copy of the engine (keepEngine in ai-worker/client.ts)
    "worker-src 'self' blob:",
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
