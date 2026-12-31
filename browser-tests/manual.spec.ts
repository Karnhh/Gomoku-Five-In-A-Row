// Finding something in the manual, and Undo beside the board it belongs to.
import type { Locator, Page } from '@playwright/test';
import { settled } from './support/look.ts';
import { expect, test } from './support/visitor.ts';

/** How far the top of something is below the menu that covers the top of the page. */
const belowMenu = (target: Locator) =>
  target.evaluate(
    (element) => element.getBoundingClientRect().top - document.querySelector('.nav')!.getBoundingClientRect().bottom,
  );

/** The heading came to rest at the top of the page, not behind the menu and not further down. */
async function expectAtTop(page: Page, id: string, { orAtTheEnd = false } = {}): Promise<void> {
  const heading = page.locator(`#${id}`);
  const fault = async () => {
    const gap = Math.round(await belowMenu(heading));
    const ended = await page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2);
    return gap >= 0 && (gap < 60 || (orAtTheEnd && ended)) ? null : `${gap} below the menu`;
  };
  await expect.poll(fault, { message: `#${id}` }).toBeNull();
}

for (const [lang, word, size] of [
  ['en-US', 'bot', [1280, 800]],
  ['th', 'บอท', [390, 844]],
  ['ka', 'ბოტ', [844, 390]],
  ['vi', 'choi voi bot', [844, 390]], // typed without its marks
] as const) {
  test(`${lang}: the search leads to the heading, not to the chapter`, async ({ visit }) => {
    const reader = await visit({ lang, size });
    const { page } = reader;
    await page.goto('/manual');
    await settled(page);
    await page.locator('.help-search').fill(word);
    const first = page.locator('main .toc a').first();
    await expect(first).toContainText(await page.locator('#bot').innerText());
    await first.click();
    await expect(page).toHaveURL(/#bot$/);
    await expectAtTop(page, 'bot');
  });
}

for (const [path, id] of [
  ['/play', 'play'],
  ['/play?bot=1', 'bot'],
  ['/play?online=1', 'online'],
  ['/multi', 'multi'],
  ['/room/ZZZZZ', 'online'],
  ['/analyze', 'next'],
  ['/patterns', 'nav'],
] as const) {
  test(`help on ${path} opens at #${id}`, async ({ visit }) => {
    const { page } = await visit({ size: [390, 844], finger: true });
    await page.goto(path);
    await page.locator('a.guide').click();
    await expect(page).toHaveURL(new RegExp(`/manual#${id}$`));
    await settled(page);
    await expectAtTop(page, id);
  });
}

test('every heading of the manual can be opened from a link, one after the other', async ({ visit }) => {
  const { page } = await visit({ lang: 'th', size: [390, 844], finger: true });
  await page.goto('/manual#reload');
  await settled(page);
  await expectAtTop(page, 'reload', { orAtTheEnd: true });
  const ids = await page
    .locator('.t-section[id], .t-section h3[id]')
    .evaluateAll((all) => all.map((element) => element.id));
  expect(ids.length).toBeGreaterThan(20);
  for (const id of [...ids].reverse()) {
    await page.evaluate((hash) => {
      location.hash = hash;
    }, id);
    await expectAtTop(page, id, { orAtTheEnd: true });
  }
});

test('a link that is pressed again leads there again, to a heading and to the top', async ({ visit }) => {
  const { page } = await visit();
  await page.goto('/manual');
  await settled(page);
  const toTheEnd = () => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  for (let i = 0; i < 2; i++) {
    await toTheEnd();
    await page.locator('.footer a[href="/manual#privacy"]').click();
    await expectAtTop(page, 'privacy');
  }
  for (let i = 0; i < 2; i++) {
    await toTheEnd();
    await page.locator('.footer a[href="/manual"]').click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  }
});

test('a visitor who scrolls on is not pulled back', async ({ visit }) => {
  const { page } = await visit({ size: [1280, 800] });
  await page.goto('/manual');
  await settled(page);
  await page.mouse.move(700, 500);
  await page.evaluate(async () => {
    location.hash = 'bot';
    const nextFrame = () =>
      new Promise((next) => {
        requestAnimationFrame(next);
      });
    for (let i = 0; i < 3; i++) await nextFrame();
  });
  await page.mouse.wheel(0, -900);
  await expect.poll(() => belowMenu(page.locator('#bot'))).toBeGreaterThan(300);
});

test('Undo stays at the board whatever is open below it', async ({ visit }) => {
  const reader = await visit({ lang: 'de', size: [360, 800], finger: true });
  const { page, board } = reader;
  await page.goto('/analyze');
  await settled(page);
  await reader.mark(112);
  await expect(reader.stones).toHaveCount(1);
  const undo = page.locator('.turn-actions .btn').last();
  const gap = async () => {
    const [button, wood] = [await undo.boundingBox(), await board.boundingBox()];
    return Math.round(button!.y - wood!.y - wood!.height);
  };
  for (const tab of await page.locator('.analyze-side .tabs button').all()) {
    await tab.click();
    await expect.poll(gap).toBeLessThan(60);
  }
  await undo.click();
  await expect(reader.stones).toHaveCount(0);
});

test('a search without a match says so, and an emptied one shows all topics again', async ({ visit }) => {
  const reader = await visit({ lang: 'ar' });
  const { page } = reader;
  await page.goto('/manual');
  await settled(page);
  const topics = page.locator('main .toc a');
  const all = await topics.count();
  await page.locator('.help-search').fill('qqqq');
  await expect(topics).toHaveCount(0);
  await expect(reader.shows('manual.noMatchingTopics')).toBeVisible();
  await page.locator('.help-search').fill('');
  await expect(topics).toHaveCount(all);
});

test('sections open and close smoothly where the styles alone cannot do it', async ({ visit }) => {
  const reader = await visit({ reducedMotion: 'no-preference' });
  const { page } = reader;
  // a browser like Safari 17, which cannot animate to the height that a text needs
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS) as (...rule: string[]) => boolean;
    CSS.supports = (...rule: string[]) => !rule[0].includes('interpolate-size') && supports(...rule);
  });
  await page.goto('/analyze');
  const box = page.locator('.workspace > .help');
  const summary = box.locator('summary');
  const height = () => box.evaluate((element) => element.getBoundingClientRect().height);
  const closed = await height();
  await summary.click();
  await expect(box).toHaveAttribute('open', '');
  await expect(box).not.toHaveAttribute('style', /overflow/);
  const opened = await height();
  expect(opened).toBeGreaterThan(closed + 20);

  await reader.pause();
  // twice in a row: halfway through closing it opens again
  await summary.evaluate((element: HTMLElement) => element.click());
  await page.waitForTimeout(60);
  await summary.evaluate((element: HTMLElement) => element.click());
  await expect.poll(height).toBe(opened);
  await expect(box).toHaveAttribute('open', '');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(box).not.toHaveAttribute('open');
  await expect.poll(height).toBe(closed); // the browser of this test has its own way as well, and takes longer
});
