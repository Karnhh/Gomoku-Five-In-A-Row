// Browser tests: build the site, start it on this machine with its API, and use it like a visitor in
// Chromium and in WebKit, the engine of Safari. Run them with `npm run test:browser`.
import { defineConfig } from '@playwright/test';
import { API_URL, SITE_URL } from './support/addresses.ts';

const ci = !!process.env.CI;

export default defineConfig({
  testMatch: '*.spec.ts',
  outputDir: 'dist/results',
  fullyParallel: true,
  forbidOnly: ci,
  // One more try on GitHub, whose machines are slow. The report still calls such a test flaky.
  retries: ci ? 1 : 0,
  workers: ci ? 4 : undefined,
  timeout: 45_000,
  expect: { timeout: 8000 },
  reporter: ci ? [['list'], ['github']] : 'list',
  use: {
    baseURL: SITE_URL,
    actionTimeout: 10_000,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: [
    {
      command: 'node --experimental-strip-types src/local.ts',
      cwd: '../server',
      url: `${API_URL}/api/health`,
      // Rooms stay in memory and pictures go to the stand-in model, whatever this shell has set.
      env: {
        PORT: new URL(API_URL).port,
        CLIENT_ORIGIN: SITE_URL,
        MONGODB_URI: '',
        MONGODB_URI_DEV: '',
        GEMINI_API_KEY: '',
        VISION_MOCK: 'true',
      },
    },
    {
      command:
        'npx vite build --outDir ../browser-tests/dist/site --emptyOutDir && node --experimental-strip-types ../browser-tests/support/serve.ts',
      cwd: '../client',
      url: SITE_URL,
      env: { VITE_ONLINE: 'true', VITE_API_URL: API_URL },
    },
  ],
});
