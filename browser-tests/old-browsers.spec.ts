// The site opens in browsers from Safari 14 on (build.target in client/vite.config.ts). Tests run in new
// ones, so these take away what the old ones lack.
import { readFileSync, readdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from './support/visitor.ts';

/** Functions that came with Safari 15.4 or later. */
async function forgetNewFunctions(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const newer: [object, string[]][] = [
      [Array.prototype, ['at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'with']],
      [String.prototype, ['at']],
      [Object, ['hasOwn', 'groupBy']],
      [AbortSignal, ['any', 'timeout']],
      [AbortSignal.prototype, ['throwIfAborted']],
      [window, ['structuredClone']],
    ];
    for (const [owner, names] of newer) for (const name of names) Reflect.deleteProperty(owner, name);
  });
}

test('no script has a pattern that looks behind, which Safari before 16.4 cannot read', () => {
  const folder = new URL('./dist/site/assets/', import.meta.url);
  const scripts = readdirSync(folder).filter((name) => name.endsWith('.js'));
  expect(scripts.length).toBeGreaterThan(10);
  const unreadable = scripts.filter((name) => /\(\?<[=!]/.test(readFileSync(new URL(name, folder), 'utf8')));
  expect(unreadable).toEqual([]);
});

// Basque and Konkani divide long words by rules of the site's own
for (const lang of ['en-US', 'eu', 'kok-Latn']) {
  test(`every page opens without the newest functions (${lang})`, async ({ visit }) => {
    const { page } = await visit({ lang });
    await forgetNewFunctions(page);
    for (const path of ['/', '/play', '/multi', '/analyze', '/theory', '/patterns', '/manual', '/references']) {
      await page.goto(path);
      await expect(page.locator('main h1').first()).toBeVisible();
    }
  });
}

test('games of two and of three and the analysis work without the newest functions', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await forgetNewFunctions(page);
  for (const path of ['/play', '/multi']) {
    await page.goto(path);
    await visitor.startGame();
    for (const point of [112, 113, 128]) await visitor.place(point);
    await expect(visitor.stones).toHaveCount(3);
    await visitor.button('common.undo').click();
    await expect(visitor.stones).toHaveCount(2);
  }
  await page.goto('/analyze?b=H8.I9&w=G8&t=2');
  await expect(visitor.stones).toHaveCount(3);
  await visitor.tap(130, visitor.board);
  await expect(visitor.stones).toHaveCount(4);
});
