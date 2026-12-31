// The site without a mouse. Safari moves between all controls with Option + Tab.
import { allLanguages } from '../client/src/i18n/languages.ts';
import type { Page } from '@playwright/test';
import { drawn, settled } from './support/look.ts';
import { openRoom } from './support/room.ts';
import { expect, test } from './support/visitor.ts';

const nextControl = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

/** What is wrong with the control that has the focus, or null outside the page. */
const focusFaults = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return null;
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    const faults: string[] = [];
    const labels = (element as HTMLInputElement).labels?.length;
    const name =
      element.innerText?.trim() ||
      element.ariaLabel ||
      element.getAttribute('aria-labelledby') ||
      labels ||
      element.title;
    if (!name) faults.push('has no name');
    if (style.boxShadow === 'none' && (style.outlineStyle === 'none' || parseFloat(style.outlineWidth) === 0)) {
      faults.push('does not show the focus');
    }
    const menu = document.querySelector('.nav')!;
    const top = menu.contains(element) ? 0 : menu.getBoundingClientRect().bottom;
    if (box.bottom <= 0 || box.top >= innerHeight) faults.push('is off the screen');
    else if (box.top < top - 1) faults.push('is behind the menu');
    return faults.map(
      (fault) => `${element.tagName} "${(element.innerText || element.ariaLabel || '').slice(0, 30)}" ${fault}`,
    );
  });

/** Goes from control to control with this key, up to 60 times, and returns how many there were. */
async function stopsWithoutFaults(page: Page, key: string): Promise<number> {
  let stops = 0;
  for (let i = 0; i < 60; i += 1) {
    await page.keyboard.press(key);
    // Nobody presses the next key before the screen shows what this one did, and a browser asked to
    // scroll to a section it has not laid out yet stops in the wrong place.
    await drawn(page);
    const found = await focusFaults(page);
    if (!found && stops) break; // past the last control
    if (!found) continue;
    stops += 1;
    // the page may still be scrolling to it
    if (found.length) {
      await expect.poll(() => focusFaults(page), { message: `${key} ${stops}`, timeout: 2000 }).toEqual([]);
    }
  }
  return stops;
}

for (const path of [
  '/',
  '/play',
  '/play?online=1',
  '/multi',
  '/analyze',
  '/theory',
  '/patterns',
  '/manual',
  '/references',
]) {
  test(`${path}: every stop has a name and can be seen, there and back`, async ({ visit, browserName }) => {
    const { page } = await visit({ size: [390, 844] });
    await page.goto(path);
    await settled(page);
    const next = nextControl(browserName);
    for (const key of [next, next.replace('Tab', 'Shift+Tab')]) {
      expect(await stopsWithoutFaults(page, key)).toBeGreaterThan(5);
    }
  });
}

test('a game, its dialog and the language menu', async ({ visit, browserName }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/play');
  await visitor.startButton.press('Enter');
  await visitor.board.press('ArrowRight');
  await visitor.board.press('Enter'); // marks the point
  await visitor.board.press('Enter');
  await expect(visitor.stones).toHaveCount(1);

  const newGame = visitor.button('common.newGame');
  await newGame.press('Enter');
  await expect(visitor.button('common.keepPlaying')).toBeFocused();
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press(nextControl(browserName));
    // nowhere, or in the dialog; never on the page behind it
    expect(await page.evaluate(() => document.activeElement?.closest('nav, main > :not(dialog)') ?? null)).toBeNull();
  }
  await page.keyboard.press('Escape');
  await expect(visitor.dialog).toHaveCount(0);
  await expect(newGame).toBeFocused();

  const menu = page.locator('.lang-trigger');
  await menu.press('Enter');
  await expect(page.locator('.lang-list button[aria-pressed=true]')).toBeFocused(); // American English
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const secondBelow = allLanguages[allLanguages.findIndex(({ code }) => code === 'en-US') + 2];
  await expect(page.locator('html')).toHaveAttribute('lang', secondBelow.code);
  await expect(menu).toBeFocused();
});

test('"Ready" keeps the focus while the room answers', async ({ visit }) => {
  const visitor = await visit();
  await openRoom(visitor);
  const ready = visitor.readyPanel.locator('.btn').last();
  await ready.press('Enter');
  await expect(visitor.readyPanel.locator('.ready-confirmation')).toBeVisible();
  await expect(ready).toBeFocused();
  await ready.press('Space');
  await expect(visitor.readyPanel.locator('.ready-confirmation')).toHaveCount(0);
  await expect(ready).toBeFocused();
});

test('the shortcuts of the browser work on the board too', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/play');
  await visitor.startGame();
  await visitor.board.focus();
  /** Whether the board keeps this key from the browser. */
  const taken = (modifier: object) =>
    visitor.board.evaluate(
      (board, keys) =>
        !board.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true, ...keys }),
        ),
      modifier,
    );
  expect(await taken({})).toBe(true); // moves to the point on the left
  for (const modifier of [{ altKey: true }, { metaKey: true }, { ctrlKey: true }]) {
    expect(await taken(modifier)).toBe(false);
  }
});
