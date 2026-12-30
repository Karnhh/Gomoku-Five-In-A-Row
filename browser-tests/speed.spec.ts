// What the site must not do: load what nobody asked for, or lay a page out again without need.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import type { Page } from '@playwright/test';
import { drawn } from './support/look.ts';
import { expect, test } from './support/visitor.ts';

const SITE = fileURLToPath(new URL('dist/site', import.meta.url));
const KB = 1024;

/** Collects the files of the site that a page asks for, each once. */
function filesOf(page: Page): Set<string> {
  const files = new Set<string>();
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/assets/')) files.add(pathname);
  });
  return files;
}

/** Their size as a host sends them: fonts are compressed already, everything else is on its way. */
const sizeInKB = (files: Iterable<string>): number =>
  [...files].reduce((sum, file) => {
    const content = readFileSync(SITE + file);
    return sum + (file.endsWith('.woff2') ? content : gzipSync(content)).length / KB;
  }, 0);

const isFont = (file: string) => file.endsWith('.woff2');

// Measured in December 2026: 325 KB in English, 375 KB in Thai, and 90 KB more for all other pages. The limits leave
// some room; raise them only for something that is worth the wait on a phone.
for (const lang of ['en-US', 'th']) {
  test(`${lang}: the first page is small, and the rest comes when the browser is idle`, async ({ visit }) => {
    const { page } = await visit({ lang });
    const files = filesOf(page);
    await page.goto('/');
    await expect(page.locator('main h1')).toBeVisible();
    const first = sizeInKB(files);
    expect(first, 'before the page is shown').toBeLessThan(420);
    await page.waitForLoadState('networkidle');
    await expect.poll(() => [...files].some((file) => file.includes('.pages'))).toBe(true); // the last to come
    await page.waitForLoadState('networkidle');
    expect(sizeInKB(files), 'with everything for the other pages').toBeLessThan(530);
  });
}

test('a visitor who saves data gets a page when they open it, not before', async ({ visit }) => {
  const { page } = await visit();
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  const files = filesOf(page);
  await page.goto('/');
  await expect.poll(() => [...files].some((file) => file.includes('worker'))).toBe(true);
  await page.waitForTimeout(1500);
  expect([...files].filter((file) => /Theory|Manual|Analyze|\.pages/.test(file))).toEqual([]);
  await page.goto('/manual');
  await expect(page.locator('#play h2')).toBeVisible();
});

test('the language menu asks for the fonts of the names in sight only', async ({ visit }) => {
  const { page } = await visit({ lang: 'th', size: [390, 844] });
  await page.goto('/');
  await expect(page.locator('.lang-trigger')).toBeVisible();
  await page.waitForLoadState('networkidle');
  const files = filesOf(page);
  await page.locator('.lang-trigger').click();
  await expect(page.locator('.lang-list button[aria-pressed=true]')).toBeInViewport();
  await page.waitForTimeout(800);
  const atOnce = [...files].filter(isFont);
  expect(atOnce.length, atOnce.join(' ')).toBeLessThan(30); // all names together need 69

  // the others come when their names do, also by keyboard, and a row is found wherever it stands
  await page.locator('.lang-list [data-code="yua-Maya"]').scrollIntoViewIfNeeded();
  await expect.poll(() => [...files].filter(isFont).length).toBeGreaterThan(atOnce.length);
  await page.locator('.lang-menu input').press('ArrowUp');
  await expect(page.locator('.lang-list button').last()).toBeFocused();
  await expect(page.locator('.lang-list button').last()).toBeInViewport();
});

// fitBoard.ts repeats when the styles dissolve the side of the board: if it were wrong about a size, it would take the
// page out and back every time the window changes there.
test('a game is not laid out twice when the window changes its size', async ({ visit }) => {
  const { page, startButton, board } = await visit({ size: [1440, 900] });
  await page.goto('/play');
  await startButton.click();
  await expect(board).toBeVisible();
  await page.evaluate(() => {
    const game = document.querySelector<HTMLElement>('.play-page')!;
    const outs: string[] = [];
    Object.assign(window, { outs });
    const watch = new MutationObserver((changes) => {
      const wasOut = changes.some(({ oldValue }) => /display:\s*none/.test(oldValue ?? ''));
      if (wasOut) outs.push(`${window.innerWidth} × ${window.innerHeight}`);
    });
    watch.observe(game, { attributes: true, attributeFilter: ['style'], attributeOldValue: true });
  });
  for (const width of [1440, 1001, 1000, 999, 861, 860, 700, 500, 499, 390]) {
    for (const height of [900, 651, 650, 649, 561, 560]) {
      await page.setViewportSize({ width, height });
      await drawn(page);
    }
  }
  expect(await page.evaluate(() => (window as unknown as { outs: string[] }).outs)).toEqual([]);
});
