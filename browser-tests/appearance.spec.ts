// The menu for the theme and the scenery, and what the home page shows on a day of the year.
import type { Page } from '@playwright/test';
import { festivals, seasons } from '../client/src/scenery/calendar.ts';
import { expect, test } from './support/visitor.ts';
import type { Visitor } from './support/visitor.ts';

const theme = (page: Page) => page.locator('html');
const landing = (page: Page) => page.locator('main.landing');

/** Opens the menu, and gives it back. */
async function openMenu({ page }: Visitor) {
  await page.locator('.theme-trigger').click();
  return page.locator('.theme-choices');
}

test('a theme is kept, and "System" follows the device again', async ({ visit }) => {
  const visitor = await visit({ colorScheme: 'light' });
  const { page } = visitor;
  await page.goto('/');
  await expect(theme(page)).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(theme(page)).toHaveAttribute('data-theme', 'dark');

  const menu = await openMenu(visitor);
  await visitor.button('appearance.light', menu).click();
  await expect(theme(page)).toHaveAttribute('data-theme', 'light');
  await expect(visitor.button('appearance.light', menu)).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(theme(page)).toHaveAttribute('data-theme', 'light'); // although the device is dark

  await visitor.button('appearance.system', await openMenu(visitor)).click();
  await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(theme(page)).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f8f5ed');
});

test('two quick changes of the theme with animations end with the last one and leave nothing behind', async ({
  visit,
}) => {
  const visitor = await visit({ colorScheme: 'light', reducedMotion: 'no-preference' });
  const { page } = visitor;
  await page.goto('/play');
  const menu = await openMenu(visitor);
  await visitor.button('appearance.dark', menu).click();
  await visitor.button('appearance.light', menu).click();
  await visitor.button('appearance.dark', menu).click();
  await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
  await expect(theme(page)).not.toHaveClass(/theme-changing/);
  expect(await theme(page).evaluate((root) => root.style.getPropertyValue('--reveal-r'))).toBe('');
});

test('the menus close with Escape, their own button and a press beside them', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/play');
  for (const [button, choices] of [
    ['.theme-trigger', '.theme-choices'],
    ['.lang-trigger', '.lang-list'],
  ]) {
    const trigger = page.locator(button);
    for (const close of [
      () => page.keyboard.press('Escape'),
      () => (button === '.theme-trigger' ? page.locator('.theme-close') : trigger).click(),
      () => page.mouse.click(5, 500),
    ]) {
      await trigger.click();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator(choices)).toBeVisible();
      await visitor.pause();
      await close();
      await expect(page.locator(choices)).toHaveCount(0);
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await visitor.pause();
    }
  }
});

test('every season can be chosen, animations can stop, and the choices are kept', async ({ visit }) => {
  const visitor = await visit({ reducedMotion: 'no-preference' });
  const { page } = visitor;
  await page.clock.setFixedTime(new Date(2027, 5, 15, 12)); // no festival is near
  await page.goto('/');
  await expect(landing(page)).toHaveAttribute('data-season', 'summer');
  const menu = await openMenu(visitor);
  for (const season of seasons) {
    await visitor.button(`appearance.${season}`, menu).click();
    await expect(landing(page)).toHaveAttribute('data-season', season);
    await expect(page.locator('.landing .scenery')).toHaveCount(1);
  }
  const animations = menu.getByRole('switch').nth(1);
  await expect(animations).toBeChecked();
  await animations.uncheck();
  await expect(landing(page)).toHaveAttribute('data-still', 'true');

  await visitor.button('appearance.minimal', menu).click();
  await expect(page.locator('.landing .scenery')).toHaveCount(0);
  for (const choice of [0, 1]) await expect(menu.getByRole('switch').nth(choice)).toBeDisabled();
  await page.reload();
  await expect(landing(page)).toHaveAttribute('data-season', 'minimal');
  await visitor.button('appearance.auto', await openMenu(visitor)).click();
  await expect(landing(page)).toHaveAttribute('data-season', 'summer');
  await expect(landing(page)).toHaveAttribute('data-still', 'true'); // what else was chosen stays
});

test('a device that asks for less movement gets none, and the menu says why', async ({ visit }) => {
  const visitor = await visit({ reducedMotion: 'reduce' });
  await visitor.page.goto('/');
  await expect(landing(visitor.page)).toHaveAttribute('data-still', 'true');
  const menu = await openMenu(visitor);
  await expect(menu.getByRole('switch').nth(1)).toBeDisabled();
  await expect(visitor.shows('appearance.reduceMotionIsEnabledOn')).toBeVisible();
  await visitor.page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(landing(visitor.page)).not.toHaveAttribute('data-still', 'true');
  await expect(menu.getByRole('switch').nth(1)).toBeEnabled();
});

test('the choices work for a visit where the browser keeps nothing', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.addInitScript(() => {
    const refuse = () => {
      throw new DOMException('no room', 'QuotaExceededError');
    };
    Object.defineProperty(window, 'localStorage', { get: () => ({ getItem: refuse, setItem: refuse }) });
  });
  await page.goto('/');
  const menu = await openMenu(visitor);
  await visitor.button('appearance.dark', menu).click();
  await visitor.button('appearance.winter', menu).click();
  await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
  await expect(landing(page)).toHaveAttribute('data-season', 'winter');
});

/** A day of each festival. */
const DAYS: Record<(typeof festivals)[number], string> = {
  songkran: '2027-04-14',
  'loy-krathong': '2027-11-13',
  'new-year': '2027-01-01',
  'chinese-new-year': '2027-02-06',
  valentine: '2027-02-14',
  tanabata: '2027-07-07',
  halloween: '2027-10-31',
  christmas: '2027-12-25',
};

test('each festival has its own drawings, its name in the menu, and can be switched off', async ({ visit }) => {
  const visitor = await visit({ timezoneId: 'Asia/Bangkok' });
  const { page } = visitor;
  const names = {
    songkran: 'songkran',
    'loy-krathong': 'loyKrathong',
    'new-year': 'newYear',
    'chinese-new-year': 'chineseNewYear',
    valentine: 'valentinesDay',
    tanabata: 'tanabata',
    halloween: 'halloween',
    christmas: 'christmas',
  };
  await page.clock.install();
  for (const festival of festivals) {
    await page.clock.setSystemTime(new Date(`${DAYS[festival]}T12:00:00+07:00`));
    await page.goto('/');
    await expect(landing(page)).toHaveAttribute('data-festival', festival);
    await expect(page.locator('.landing .river-scene, .landing .festival-art, .landing .bursts')).toHaveCount(1);
    const menu = await openMenu(visitor);
    await expect(menu.locator('.festival-name')).toHaveText(visitor.shown(`appearance.${names[festival]}`));
    await menu.getByRole('switch').first().uncheck();
    await expect(landing(page)).not.toHaveAttribute('data-festival');
    await visitor.pause(); // the name of the festival has gone from under the finger
    await menu.getByRole('switch').first().check();
    await expect(landing(page)).toHaveAttribute('data-festival', festival);
  }
});

test('an open page changes its scenery at midnight, into the New Year and out of it', async ({ visit }) => {
  const visitor = await visit({ timezoneId: 'Asia/Bangkok' });
  const { page } = visitor;
  await page.clock.install({ time: new Date('2026-12-30T23:59:50+07:00') });
  await page.goto('/');
  await expect(landing(page)).toHaveAttribute('data-season', 'winter');
  await expect(landing(page)).not.toHaveAttribute('data-festival');
  await page.clock.runFor(15_000); // 31 December
  await expect(landing(page)).toHaveAttribute('data-festival', 'new-year');
  for (const nextDay of ['2027-01-01', '2027-01-02']) {
    await page.clock.fastForward('24:00:00');
    await expect(landing(page), nextDay).toHaveAttribute('data-festival', 'new-year');
  }
  await page.clock.fastForward('24:00:00'); // 3 January
  await expect(landing(page)).not.toHaveAttribute('data-festival');
  await expect(landing(page)).toHaveAttribute('data-season', 'winter');
});

test('a game with clocks goes on over midnight and into the New Year', async ({ visit }) => {
  const visitor = await visit({ timezoneId: 'Asia/Bangkok' });
  const { page } = visitor;
  await page.clock.install({ time: new Date('2026-12-31T23:59:50+07:00') });
  await page.goto('/play');
  await visitor.startButton.click();
  await page.clock.runFor(500);
  const clocks = page.locator('.player .clock');
  const place = async (point: number) => {
    await visitor.mark(point);
    await page.clock.runFor(100);
    await visitor.mark(point);
    await page.clock.runFor(100);
  };
  await place(112);
  await page.clock.runFor(20_000); // now it is the next year
  await place(113);
  await expect(visitor.stones).toHaveCount(2);
  await expect(clocks).toHaveCount(2);
  await expect(visitor.status).not.toHaveClass(/over/);
  await expect(clocks.nth(1)).toHaveText(/^\D*4:39|4:40/);
});
