// The highlight of a row of choices can be dragged to another choice, with a mouse or a finger.
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/visitor.ts';

const centerOf = async (choice: Locator): Promise<[x: number, y: number]> => {
  const box = (await choice.boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2];
};

/** Where the highlight is, as the group tells its styles. */
const highlight = (group: Locator) =>
  group.evaluate((element) =>
    ['x', 'width'].map((side) => parseFloat(element.style.getPropertyValue(`--choice-${side}`))),
  );
const boxOf = (choice: Locator) => choice.evaluate((element: HTMLElement) => [element.offsetLeft, element.offsetWidth]);

/** The advice times on the analysis page, seven in a row. */
async function openTimes(page: Page): Promise<{ group: Locator; choices: Locator }> {
  await page.goto('/analyze');
  await page.locator('.options > summary').click();
  const group = page.locator('.options .sliding-choices');
  await group.scrollIntoViewIfNeeded();
  await expect(group).toHaveAttribute('data-indicator', '');
  return { group, choices: group.locator('button') };
}

test('a mouse drags the highlight, which follows it and settles on the nearest choice', async ({ visit }) => {
  const { page } = await visit();
  const { group, choices } = await openTimes(page);
  await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true');
  const [from, y] = await centerOf(choices.nth(1));
  const [to] = await centerOf(choices.nth(4));

  await page.mouse.move(from, y);
  await page.mouse.down();
  await page.mouse.move((from + to) / 2, y, { steps: 5 });
  await expect(group).toHaveAttribute('data-dragging', /.*/);
  const [x, width] = await highlight(group);
  const [[left], [right, last]] = [await boxOf(choices.nth(1)), await boxOf(choices.nth(4))];
  expect(x).toBeGreaterThan(left);
  expect(x + width).toBeLessThan(right + last);
  await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true'); // nothing is chosen on the way

  await page.mouse.move(to + 3, y, { steps: 5 });
  await page.mouse.up();
  await expect(choices.nth(4)).toHaveAttribute('aria-pressed', 'true');
  await expect(group).not.toHaveAttribute('data-dragging', /.*/);
  expect(await highlight(group)).toEqual(await boxOf(choices.nth(4)));
});

test('letting go far below the choices, or a tap that hardly moves, is no slide', async ({ visit }) => {
  const { page } = await visit();
  const { group, choices } = await openTimes(page);
  const [from, y] = await centerOf(choices.nth(1));
  const [to] = await centerOf(choices.nth(5));
  await page.mouse.move(from, y);
  await page.mouse.down();
  await page.mouse.move(to, y, { steps: 4 });
  await page.mouse.move(to, y + 90, { steps: 2 });
  await page.mouse.up();
  await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true');
  expect(await highlight(group)).toEqual(await boxOf(choices.nth(1)));

  await page.waitForTimeout(450); // a click this soon would be taken for the second half of a double tap
  await page.mouse.move(to, y);
  await page.mouse.down();
  await page.mouse.move(to + 2, y);
  await page.mouse.up();
  await expect(choices.nth(5)).toHaveAttribute('aria-pressed', 'true');
});

test('links between pages slide as well, from right to left too', async ({ visit }) => {
  const { page } = await visit({ lang: 'fa' });
  await page.goto('/theory');
  const links = page.locator('.learn-nav a');
  const [from, y] = await centerOf(links.nth(0));
  const [to] = await centerOf(links.nth(2));
  expect(to).toBeLessThan(from);
  await page.mouse.move(from, y);
  await page.mouse.down();
  await page.mouse.move(to, y, { steps: 6 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/manual$/);
  await expect(page.locator('.learn-nav a').nth(2)).toHaveAttribute('aria-current', 'page');
});

test('a finger slides at once sideways, after a moment when it rests, and scrolls the page otherwise', async ({
  visit,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium lets a test move a finger');
  const { page } = await visit({ size: [390, 844], finger: true });
  const { group, choices } = await openTimes(page);
  const session = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: { x: number; y: number }[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints });
  const [from, y] = await centerOf(choices.nth(1));
  const [to, below] = await centerOf(choices.last()); // on a phone the choices may stand in two rows

  await touch('touchStart', { x: from, y });
  await expect(group).toHaveAttribute('data-dragging', /.*/); // it rested, and the highlight came along
  for (const part of [0.3, 0.6, 1]) {
    await touch('touchMove', { x: from + (to - from) * part, y: y + (below - y) * part });
  }
  await touch('touchEnd');
  await expect(choices.last()).toHaveAttribute('aria-pressed', 'true');
  await expect(group).not.toHaveAttribute('data-dragging', /.*/);

  await page.waitForTimeout(450);
  await touch('touchStart', { x: from, y });
  await touch('touchMove', { x: from, y: y - 40 });
  await touch('touchMove', { x: from, y: y - 120 });
  await expect(group).not.toHaveAttribute('data-dragging', /.*/);
  await touch('touchEnd');
  await expect(choices.last()).toHaveAttribute('aria-pressed', 'true');
});

test('a slide that the browser takes away changes nothing', async ({ visit }) => {
  const { page } = await visit();
  const { group, choices } = await openTimes(page);
  const [from, y] = await centerOf(choices.nth(1));
  const [to] = await centerOf(choices.nth(4));
  await page.mouse.move(from, y);
  await page.mouse.down();
  await page.mouse.move(to, y, { steps: 4 });
  await expect(group).toHaveAttribute('data-dragging', /.*/);
  await group.dispatchEvent('pointercancel', { pointerId: 1 });
  await expect(group).not.toHaveAttribute('data-dragging', /.*/);
  await page.mouse.up();
  await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true');
  expect(await highlight(group)).toEqual(await boxOf(choices.nth(1)));
});
