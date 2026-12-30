// Vite build settings for the client. The engine worker is built as an ES module,
// and the built page gets a Content Security Policy naming exactly what it may load.
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { assertSafeApi } from './apiAddress.ts';
import { bundledNotices } from './bundledNotices.ts';
import { contentSecurityPolicy } from './contentSecurityPolicy.ts';
import { localeBundles } from './localeBundles.ts';

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // Never inherit the production API in a preview because a shared VITE_API_URL was set.
  const preview = process.env.VERCEL_ENV === 'preview';
  const configured = (preview ? env.VITE_PREVIEW_API_URL : env.VITE_API_URL)?.trim();
  const api = configured || (command === 'serve' ? 'http://localhost:3000' : '');
  if (api) assertSafeApi(api);
  // The local dev server and the Vercel preview built from dev; never the live site.
  const devSite = command === 'serve' || (preview && process.env.VERCEL_GIT_COMMIT_REF === 'dev');
  return {
    define: {
      __SCENE_ADMIN__: JSON.stringify(devSite), // the scenery inspector at /admin
      __DRAFT_LANGUAGES__: JSON.stringify(devSite), // languages still being translated
      'import.meta.env.VITE_API_URL': JSON.stringify(api),
      'import.meta.env.VITE_ONLINE': JSON.stringify(api ? env.VITE_ONLINE || 'false' : 'false'),
    },
    plugins: [react(), localeBundles(devSite), contentSecurityPolicy(api), bundledNotices()],
    worker: { format: 'es' },
    build: {
      // Vite itself asks for Safari 16 since version 7. Older phones miss some of the looks, but can play.
      target: ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14'],
      // Vite's own choice, Lightning CSS, turns "start" and "end" into left and right for these browsers by a list of
      // languages. That is wrong for one that is written in several scripts, such as Azerbaijani: the page says itself
      // which way it reads.
      cssMinify: 'esbuild',
      // After a preload fails, Safari does not ask for that file again, not even when the page is
      // reloaded. The site fetches its pages ahead by itself anyway (lazyPages.ts).
      modulePreload: false,
      // fonts always stay files, so the policy's font-src 'self' covers them (Vite would inline the smallest as data: URLs)
      assetsInlineLimit: (file: string) => (/\.woff2?$/.test(file) ? false : undefined),
    },
  };
});
