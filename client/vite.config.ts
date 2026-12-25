// Vite build settings for the client. The engine worker is built as an ES module,
// and the built page gets a Content Security Policy naming exactly what it may load.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { defineConfig, loadEnv, version as viteVersion } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { PAGE_FILES } from './src/i18n/files.ts';

/**
 * Adds a Content Security Policy to the built index.html. If an attacker ever
 * managed to slip markup into a page (or a library had a hole nobody knows of
 * yet), the browser would still refuse to run scripts from anywhere but this
 * site, or to send data anywhere but the API. Only for builds: the development
 * server injects inline scripts of its own. Framing is refused by a header (see
 * vercel.json), since a <meta> policy cannot do that.
 */
function contentSecurityPolicy(apiUrl: string): Plugin {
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

/** Ship the exact notices from packages Vite loaded, including the locally hosted fonts. */
function bundledNotices(): Plugin {
  return {
    name: 'bundled-notices',
    apply: 'build',
    generateBundle(_, bundle) {
      const roots = new Set<string>();
      // code, and files such as the fonts that a stylesheet of the site takes from a package
      const files = Object.values(bundle).flatMap((f) =>
        f.type === 'asset' ? f.originalFileNames.map((name) => resolve(import.meta.dirname, name)) : [],
      );
      for (const id of [...this.getModuleIds(), ...files]) {
        if (id.startsWith('\0')) continue;
        const root = id.match(/^(.+\/node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];
        if (root) roots.add(root);
      }
      const sections = [...roots].map((root) => {
        const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
        const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].find((f) => existsSync(join(root, f)));
        if (!file) throw new Error(`Review the license for ${pkg.name} before distributing it`);
        return `${pkg.name} ${pkg.version}\n\n${readFileSync(join(root, file), 'utf8').trim()}`;
      });
      for (const [font, folder] of [
        ['Noto Sans Cuneiform', 'cuneiform'],
        ['Noto Sans Egyptian Hieroglyphs', 'egyptian'],
      ]) {
        const license = readFileSync(new URL(`src/i18n/${folder}/LICENSE.txt`, import.meta.url), 'utf8');
        sections.push(`${font} (subset)\n\n${license.trim()}`);
      }
      // Vite adds a few lines of its own that load the files of a page. The rest of its license file is
      // about packages it uses itself, which are not in the site.
      const vite = dirname(createRequire(import.meta.url).resolve('vite/package.json'));
      const own = readFileSync(join(vite, 'LICENSE.md'), 'utf8').match(/^MIT License\n[^]*?SOFTWARE\.\n/m)?.[0];
      if (!own) throw new Error('Review the license for vite before distributing it');
      sections.push(`vite ${viteVersion}\n\n${own.trim()}`);
      this.emitFile({
        type: 'asset',
        fileName: 'THIRD_PARTY_NOTICES.txt',
        source: sections.sort().join('\n\n---------\n\n') + '\n',
      });
    },
  };
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // Never inherit the production API in a preview because a shared VITE_API_URL was set.
  const preview = process.env.VERCEL_ENV === 'preview';
  const api =
    (preview ? env.VITE_PREVIEW_API_URL : env.VITE_API_URL)?.trim() ||
    (command === 'serve' ? 'http://localhost:3000' : '');
  if (api) {
    const url = new URL(api);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.protocol !== 'https:' && !(local && url.protocol === 'http:' && !process.env.VERCEL))
    ) {
      throw new Error('Use an HTTPS API URL without credentials, query or fragment');
    }
  }
  // The local dev server and the Vercel preview built from dev; never the live site.
  const devSite =
    command === 'serve' || (command === 'build' && preview && process.env.VERCEL_GIT_COMMIT_REF === 'dev');
  return {
    define: {
      __SCENE_ADMIN__: JSON.stringify(devSite), // the scenery inspector at /admin
      __DRAFT_LANGUAGES__: JSON.stringify(devSite), // languages still being translated
      'import.meta.env.VITE_API_URL': JSON.stringify(api),
      'import.meta.env.VITE_ONLINE': JSON.stringify(api ? env.VITE_ONLINE || 'false' : 'false'),
    },
    plugins: [react(), contentSecurityPolicy(api), bundledNotices()],
    worker: { format: 'es' },
    build: {
      // Vite itself asks for Safari 16 since version 7. Older phones miss some of the looks, but can play.
      target: ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14'],
      // After a preload fails, Safari does not ask for that file again, not even when the page is
      // reloaded. The site fetches its pages ahead by itself anyway (lazyPages.ts).
      modulePreload: false,
      // fonts always stay files, so the policy's font-src 'self' covers them (Vite would inline the smallest as data: URLs)
      assetsInlineLimit: (file: string) => (/\.woff2?$/.test(file) ? false : undefined),
      rollupOptions: {
        output: {
          // Two downloads per language, however many files its folder has: see i18n/files.ts.
          manualChunks: (id: string) => {
            const [, lang, file] = /\/locales\/([\w-]+)\/(\w+)\.json$/.exec(id) ?? [];
            return lang && `locale-${lang}${PAGE_FILES.includes(file) ? '-pages' : ''}`;
          },
        },
      },
    },
  };
});
