// How often an open room asks the server. Pages that nobody looks at ask less, and nobody may notice.
import type { Page } from '@playwright/test';
import { join, openRoom, startGame, whoseTurn } from './support/room.ts';
import { expect, test } from './support/visitor.ts';
import type { Visitor } from './support/visitor.ts';

const asksForRoom = (request: { method(): string; url(): string }) =>
  request.method() === 'GET' && /\/api\/(rooms|multi)\/[A-Z0-9]{5}$/.test(request.url());

/** How often the page asks in the next `ms`. */
async function asks(page: Page, ms = 4000): Promise<number> {
  let count = 0;
  const note = (request: Parameters<typeof asksForRoom>[0]) => {
    if (asksForRoom(request)) count += 1;
  };
  page.on('request', note);
  await page.waitForTimeout(ms);
  page.off('request', note);
  return count;
}

const FAST = 3; // of 4, for a busy machine
const SLOW = 2; // one, or two when the first one comes at once

/** The page asks because of what is done to it: its timers stand still meanwhile. */
async function asksAtOnce(page: Page, act: () => Promise<unknown>): Promise<void> {
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await page.waitForTimeout(300); // for the answer to a question of that last second
  await Promise.all([page.waitForRequest(asksForRoom, { timeout: 2000 }), act()]);
  await page.clock.resume();
}

/** What the browser does when another tab covers this one, or it is seen again. */
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

/** Nobody touches the pages for more than a minute. */
async function leaveAlone(...visitors: Visitor[]): Promise<void> {
  for (const { page } of visitors) await page.clock.fastForward(61_000);
}

test('a hidden player asks less, stays online and sees the board at once on return', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit({ lang: 'th' })];
  for (const { page } of [host, guest]) await page.clock.install();
  await openRoom(host, guest);
  const [first, second] = await startGame(host, guest);
  expect(await asks(second.page)).toBeGreaterThanOrEqual(FAST);

  await setHidden(second.page, true);
  await first.place(112);
  const [count] = await Promise.all([
    asks(second.page, 8000),
    (async () => {
      for (let i = 0; i < 15; i++) {
        await expect(first.page.locator('.player .dot.on')).toHaveCount(2, { timeout: 1 });
        await first.page.waitForTimeout(500);
      }
    })(),
  ]);
  expect(count).toBeLessThanOrEqual(4);
  expect(count).toBeGreaterThanOrEqual(2);

  await asksAtOnce(second.page, () => setHidden(second.page, false));
  await second.place(113);
  await expect(first.stones).toHaveCount(2);
  expect(await asks(second.page)).toBeGreaterThanOrEqual(FAST);
});

test('nobody asks for the room before having a seat in it', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit()];
  const address = await openRoom(host);
  await guest.page.goto(address);
  // The server takes its time, and the guest comes back to the page again and again meanwhile.
  await guest.page.evaluate(() => {
    const order: string[] = [];
    const send = window.fetch;
    window.fetch = async (input, init) => {
      const asked = String(input);
      if (/\/api\/rooms\/[A-Z0-9]{5}$/.test(asked)) order.push('ask');
      if (!asked.endsWith('/join')) return send(input, init); // the page fetches other things too
      await new Promise((done) => {
        setTimeout(done, 500);
      });
      const answer = await send(input, init);
      order.push('seat');
      return answer;
    };
    setInterval(() => document.dispatchEvent(new Event('visibilitychange')), 20);
    Object.assign(window, { order });
  });
  await guest.button('online.joinRoom').click();
  await expect(guest.board).toBeVisible();
  const order = await guest.page.evaluate(() => (window as unknown as { order: string[] }).order);
  expect(order.slice(0, 2)).toEqual(['seat', 'ask']);
});

test('a finished room rests when it is left alone, and wakes up for a touch and for a rematch', async ({ visit }) => {
  test.slow();
  const [host, guest] = [await visit(), await visit({ lang: 'ka' })];
  for (const { page } of [host, guest]) await page.clock.install();
  await openRoom(host, guest);
  const [first, second] = await startGame(host, guest);

  await leaveAlone(first, second); // somebody thinks for long
  expect(await asks(first.page)).toBeGreaterThanOrEqual(FAST);
  await first.place(112);
  await expect(second.stones).toHaveCount(1);

  await second.button('common.resign').click();
  await second.button('online.yesResign').click();
  for (const visitor of [first, second]) await expect(visitor.status).toHaveClass(/over/);
  expect(await asks(first.page)).toBeGreaterThanOrEqual(FAST);

  // the mouse of the first player lies on the board all the time
  await leaveAlone(first, second);
  const counts = await Promise.all([asks(first.page), asks(second.page)]);
  for (const count of counts) expect(count).toBeLessThanOrEqual(SLOW);
  for (const count of counts) expect(count).toBeGreaterThanOrEqual(1);

  await asksAtOnce(first.page, () => first.page.mouse.move(300, 300));
  expect(await asks(first.page)).toBeGreaterThanOrEqual(FAST);

  await first.button('online.askForRematch').click();
  await expect(second.button('online.acceptRematch')).toBeVisible({ timeout: 4000 }); // second sleeps still
  await leaveAlone(first); // whoever asked must see the start in time: the clock runs from then on
  expect(await asks(first.page)).toBeGreaterThanOrEqual(FAST);
  await second.button('online.acceptRematch').click();
  await whoseTurn([first, second]);
  await expect(first.stones).toHaveCount(0);
});

test('a finished room for more than two rests too, until somebody is ready', async ({ visit }) => {
  test.slow();
  const players = [await visit(), await visit({ lang: 'pl' }), await visit({ lang: 'ja', finger: true })];
  const [host, second, third] = players;
  for (const { page } of players) await page.clock.install();
  await host.page.goto('/multi');
  await host.page.locator('.player-count-options button').first().click();
  await host.page.locator('.online-card .btn').first().click();
  await expect(host.page).toHaveURL(/\/multi\/[A-Z0-9]{5}$/);
  for (const guest of [second, third]) await join(guest, host.page.url());
  for (const player of players) await player.button('online.readyButton').click();
  await whoseTurn(players);
  for (const player of [second, third]) {
    await player.button('multiplayer.withdrawFromGame').click();
    await player.button('multiplayer.yesWithdraw').click();
  }
  for (const player of players) await expect(player.status).toHaveClass(/over/);

  await leaveAlone(...players);
  for (const count of await Promise.all(players.map(({ page }) => asks(page)))) expect(count).toBeLessThanOrEqual(SLOW);

  await third.button('online.readyForNextGame').click();
  await expect(host.page.locator('.ready-mark.confirmed')).toHaveCount(1, { timeout: 4000 });
  await leaveAlone(...players);
  for (const count of await Promise.all(players.map(({ page }) => asks(page)))) {
    expect(count).toBeGreaterThanOrEqual(FAST);
  }
});
