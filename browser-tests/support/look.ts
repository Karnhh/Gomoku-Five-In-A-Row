// What a careful eye would notice on a page. look.spec.ts plants faults to prove that they are found.
import { expect } from '@playwright/test';
import type { ElementHandle, Locator, Page } from '@playwright/test';
import { CONTRAST } from './contrast.ts';
import { faultsIn } from './inPage.ts';
import type { Check } from './inPage.ts';
import { LAYOUT } from './layout.ts';
import { LINES } from './lines.ts';

/**
 * The screen shows what was done last. WebKit for Linux now and then draws nothing for seconds after it
 * was started: the page answers, but what waits for a picture, such as a ResizeObserver, waits too.
 */
export const drawn = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((done) => {
        requestAnimationFrame(() => requestAnimationFrame(done));
      }),
  );

/** Wait until a page has its content and its fonts. */
export async function settled(page: Page): Promise<void> {
  await expect(page.locator('main').first()).toBeVisible();
  await expect(page.locator('.skeleton')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await drawn(page);
}

/** Open every folded part of the page, so that what is in it is checked too. */
export const unfold = (page: Page) =>
  page.evaluate(() => {
    for (const part of document.querySelectorAll<HTMLDetailsElement>('main details')) part.open = true;
  });

/** Expect a page without faults, giving it a moment to finish moving. */
const expectNone = (page: Page, check: Check, where: string) =>
  expect.poll(() => faultsIn(page, check), { message: where, timeout: 3000 }).toEqual([]);

/** No text is cut off, covered or outside the page, and no button lies over another one. */
export async function expectGoodLayout(page: Page, where: string): Promise<void> {
  await drawn(page);
  await expectNone(page, LAYOUT, where);
}

/** No line starts with a mark that belongs to the word before it, or ends with one that opens the next. */
export async function expectGoodLines(page: Page, where: string): Promise<void> {
  await drawn(page);
  await expectNone(page, LINES, where);
}

/** Every text stands out from what is behind it. */
export async function expectReadableColors(page: Page, where: string): Promise<void> {
  await expectNone(page, CONTRAST, where);
}

/** Expect every box that shortens a long text to leave the tops and feet of its letters alone. */
export async function expectWholeLetters(page: Page, where: string): Promise<void> {
  const boxes = await page.evaluateHandle(() =>
    [...document.querySelectorAll<HTMLElement>('body *')].filter(
      (element) =>
        getComputedStyle(element).textOverflow === 'ellipsis' && element.checkVisibility() && element.innerText.trim(),
    ),
  );
  const count = await boxes.evaluate((all) => all.length);
  expect(count, `${where}: boxes that shorten a text`).toBeGreaterThan(0);
  for (let i = 0; i < count; i += 1) {
    await expectWholeFeet(page, await boxes.evaluateHandle((all, nth) => all[nth], i), where);
  }
}

/**
 * Too little is lost to measure, so this compares pictures: as it is, and with the letters let out of the box.
 */
async function expectWholeFeet(page: Page, box: ElementHandle<HTMLElement>, where: string): Promise<void> {
  if (await box.evaluate((element) => getComputedStyle(element).overflowY === 'visible')) return; // cuts sideways only
  // to the middle of the screen, where the pictures have room above and below it
  await box.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const place = await box.boundingBox();
  if (!place || place.height < 6) return; // only for screen readers
  // again if something else changed there between the pictures
  await expect(async () => {
    const now = await edgesOf(page, place);
    await box.evaluate((element) => element.style.setProperty('overflow', 'clip visible', 'important'));
    const whole = await edgesOf(page, place);
    await box.evaluate((element) => element.style.removeProperty('overflow'));
    const lost = await page.evaluate(differentPixels, [now, whole]);
    expect(lost, `${where}: pixels cut off "${await box.innerText()}"`).toBe(0);
  }).toPass({ timeout: 5000 });
}

/** Expect the text of an empty field to keep the tops and feet of its letters. */
export async function expectWholePlaceholder(page: Page, field: Locator, where: string): Promise<void> {
  const picture = async () => [(await field.screenshot()).toString('base64')];
  const now = await picture();
  const style = await page.addStyleTag({ content: '::placeholder { overflow: visible !important }' });
  const whole = await picture();
  await style.evaluate((element) => (element as Element).remove());
  expect(await page.evaluate(differentPixels, [now, whole]), `${where}: pixels cut off`).toBe(0);
}

type Box = Record<'x' | 'y' | 'width' | 'height', number>;

/**
 * Pictures of the screen above and below a box, and of 1px of the box itself: its edge can lie between two
 * pixels, and that is where a foot is lost.
 */
async function edgesOf(page: Page, { x, y, width, height }: Box): Promise<string[]> {
  const edges = [y - 8, y + height - 1].map((top) => ({ x, width, y: top, height: 9 }));
  const pictures: string[] = [];
  for (const clip of edges) pictures.push((await page.screenshot({ clip })).toString('base64'));
  return pictures;
}

/** How many pixels differ clearly; browsers do not draw the same letter twice in quite the same shades. */
async function differentPixels([before, after]: string[][]): Promise<number> {
  const pixels = async (picture: string) => {
    const bytes = Uint8Array.from(atob(picture), (char) => char.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
    canvas.drawImage(image, 0, 0);
    return canvas.getImageData(0, 0, image.width, image.height).data;
  };
  let different = 0;
  for (let i = 0; i < before.length; i += 1) {
    const [a, b] = [await pixels(before[i]), await pixels(after[i])];
    for (let at = 0; at < a.length; at += 4) {
      if ([0, 1, 2].some((color) => Math.abs(a[at + color] - b[at + color]) > 64)) different += 1;
    }
  }
  return different;
}
