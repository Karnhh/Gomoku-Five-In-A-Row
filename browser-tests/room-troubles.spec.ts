// Online rooms when something goes wrong, and the questions before something is lost.
import type { Page } from '@playwright/test';
import { API_URL } from './support/addresses.ts';
import { join, openRoom, startGame } from './support/room.ts';
import { expect, test } from './support/visitor.ts';

const CORS = { 'Access-Control-Allow-Origin': '*' };
const ROOMS = new RegExp(`^${API_URL}/api/(rooms|multi)`);

/** From now on the API answers like this about rooms, or not at all. */
async function answerWith(page: Page, answer: { status: number; json: object } | null): Promise<void> {
  await page.unroute(ROOMS);
  await page.route(ROOMS, (route) => (answer ? route.fulfill({ ...answer, headers: CORS }) : route.abort()));
}

const DISABLED = { status: 503, json: { code: 'ROOMS_DISABLED', error: 'online rooms are unavailable' } };
const BROKEN = { status: 500, json: { error: 'server error' } };

for (const path of ['/play?online=1', '/multi?online=1']) {
  test(`${path}: a room that cannot be made says why, and the button works again`, async ({ visit }) => {
    const visitor = await visit();
    const { page } = visitor;
    await page.goto(path);
    for (const [answer, words] of [
      [DISABLED, 'common.onlineRoomsAreUnavailable'],
      [BROKEN, 'common.couldntCreateRoomTryAgain'],
      [null, 'common.couldNotReachServerCheck'],
    ] as const) {
      await answerWith(page, answer);
      await visitor.startButton.click();
      await expect(page.getByRole('alert')).toHaveText(visitor.shown(words));
      await visitor.pause();
    }
    await page.unroute(ROOMS);
    await visitor.startButton.click();
    await expect(page).toHaveURL(/\/(room|multi)\/[A-Z0-9]{5}$/);
  });
}

test('a visitor who turns to something else while the room is being made is not called back', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  /** Asks for a room, does something else before the answer comes, and looks where that has led. */
  const createAnd = async (lobby: string, create: string, turnAway: () => Promise<void>) => {
    let answer = () => {};
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    await page.route(ROOMS, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(lobby);
    await page.locator(create).click();
    await turnAway();
    const answered = page.waitForResponse(ROOMS);
    answer();
    await (await answered).finished();
    await page.waitForTimeout(500);
    await page.unroute(ROOMS);
  };

  // the other page may still be on its way, with the old one on the screen
  await createAnd('/play?online=1', '.setup-card .btn.big', async () => {
    await page.locator('.nav-links a[href="/theory"]').click();
    await expect(page).toHaveURL(/\/theory$/);
  });
  await expect(page).toHaveURL(/\/theory$/);

  // a game on this device, at the same address
  await createAnd('/multi', '.online-card .btn.big', () => visitor.startGame());
  await expect(page).toHaveURL(/\/multi$/);
  await expect(visitor.dialog).toHaveCount(0);
  await expect(visitor.boardToPlay).toBeVisible();
});

test('an address that is no room, a server without rooms and one that is away each have their page', async ({
  visit,
}) => {
  const [host, guest] = [await visit(), await visit({ lang: 'th' })];
  const { page } = guest;
  await page.goto('/room/ABC');
  await expect(guest.shows('online.invalidRoomCode')).toBeVisible();
  await expect(guest.button('online.joinRoom')).toHaveCount(0);

  const address = await openRoom(host);
  await answerWith(page, DISABLED);
  await page.goto(address);
  await guest.button('online.joinRoom').click();
  await expect(guest.shows('online.onlineRoomsAreUnavailable')).toBeVisible();
  await answerWith(page, null);
  await guest.pause();
  await guest.button('common.tryAgain').click();
  await expect(guest.shows('common.couldNotReachServerRetrying')).toBeVisible();
  await page.unroute(ROOMS);
  await expect(guest.board).toBeVisible(); // it asked again by itself
});

test('time-outs, resigning and leaving are asked about first', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit({ lang: 'de' })];
  await openRoom(host, guest);
  const [first, second] = await startGame(host, guest);

  const form = first.page.locator('.pause-form');
  await first.button('online.askForTimeOut').click();
  await form.locator('button').first().click(); // "Cancel"
  await expect(form).toHaveCount(0);
  await first.button('online.askForTimeOut').click();
  await first.button('online.sendRequest').click();
  await second.button('online.decline').click();
  await expect(first.button('online.askForTimeOut')).toBeEnabled();
  await expect(first.page.locator('.pause-overlay')).toHaveCount(0);

  const question = first.page.locator('.callout.danger');
  await first.button('common.resign').click();
  await question.locator('button').first().click(); // "Cancel"
  await expect(question).toHaveCount(0);

  await first.button('online.leaveRoom').click();
  await first.dialog.locator('button').first().click(); // "Cancel"
  await expect(first.dialog).toHaveCount(0);
  await expect(first.boardToPlay).toBeVisible();

  await first.pause();
  await first.button('common.resign').click();
  await first.button('online.yesResign').click();
  for (const visitor of [first, second]) await expect(visitor.status).toHaveClass(/over/);
  await expect(second.page.locator('.player.winner, .player.is-winner')).toHaveCount(1);
});

test('one tap is enough when "tap twice" is off, and advice follows the turn', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit()];
  await openRoom(host, guest);
  const [first, second] = await startGame(host, guest);
  await first.page
    .locator('label', { hasText: first.shown('common.tapTwiceToConfirmMove') })
    .locator('input')
    .uncheck();
  await first.mark(112);
  await expect(second.stones).toHaveCount(1);

  const advice = second.page.locator('.hint-box');
  await advice.locator('input[type=checkbox]').first().check();
  await expect(advice.locator('.hint-line b')).toHaveText(/^[A-O]\d{1,2}$/);
  await advice.locator('.think-settings summary').click();
  await advice.locator('.think-settings button').last().click();
  await expect(advice.locator('.hint-line b')).toHaveText(/^[A-O]\d{1,2}$/);
  await second.place(113);
  await expect(second.shows('common.adviceAppearsOnYourTurn').last()).toBeVisible();
  await expect(first.stones).toHaveCount(2);
});

test('the server can refuse a move that this page still thought possible', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit()];
  await openRoom(host, guest);
  const [first, second] = await startGame(host, guest);
  await first.page.route(/\/move$/, (route) =>
    route.fulfill({ status: 409, json: { error: 'conflict, try again' }, headers: CORS }),
  );
  await first.place(112);
  await expect(first.shows('online.roomHasChangedPleaseTry')).toBeVisible();
  await expect(first.stones).toHaveCount(0);
  await first.page.unroute(/\/move$/);
  await first.pause();
  await first.place(112);
  await expect(second.stones).toHaveCount(1);
  await expect(first.shows('online.roomHasChangedPleaseTry')).toHaveCount(0);
});

test('leaving before the game cancels "Ready", and stays if that fails', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit({ lang: 'th' })];
  await openRoom(host, guest);
  await guest.button('online.readyButton').click();
  await expect(guest.readyPanel).toContainText(guest.text('online.youreReady'));

  await guest.page.route(/\/ready$/, (route) => route.abort());
  await guest.button('online.leaveRoom').click();
  await expect(guest.dialog).toContainText(guest.text('online.leavingCancelsYourConfirmation').trim());
  await guest.button('online.leaveRoom', guest.dialog).click();
  await expect(guest.dialog).toHaveCount(0);
  await expect(guest.board).toBeVisible();

  await guest.page.unroute(/\/ready$/);
  await guest.pause();
  await guest.button('online.leaveRoom').click();
  await guest.button('online.leaveRoom', guest.dialog).click();
  await expect(guest.page).toHaveURL(/\/play/);
  await host.button('online.readyButton').click();
  await expect(host.shows('online.waitingForYourFriend')).toBeVisible(); // the game did not start without them
});

test('a browser that keeps nothing says so, and the link can still be copied by hand', async ({ visit }) => {
  const host = await visit();
  const { page } = host;
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      if (key.includes('token') || key.includes('seat') || key.includes('room')) throw new Error('full');
      setItem.call(this, key, value);
    };
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  const address = await openRoom(host);
  await expect(host.shows('common.yourBrowserCouldNotSave')).toBeVisible();
  await host.button('common.copyLink').click();
  await expect(page.locator('.link-text')).toHaveText(address);
  await host.button('online.leaveRoom').click();
  await expect(host.dialog).toContainText(host.text('online.yourBrowserCouldntSaveYour'));
});

test('three to eight: spectators see who plays, and a player can withdraw', async ({ visit }) => {
  const [host, second, third, watcher] = [await visit(), await visit(), await visit(), await visit({ lang: 'ar' })];
  await host.page.goto('/multi?online=1');
  await host.page.locator('.player-count-options button').first().click(); // three
  await host.startButton.click();
  await expect(host.board).toBeVisible();
  await host.pause();
  const address = host.page.url();
  for (const visitor of [second, third]) await join(visitor, address);
  for (const visitor of [host, second, third]) await visitor.button('online.readyButton').click();
  await join(watcher, address);
  await expect(watcher.boardToPlay).toHaveCount(0);
  await expect(watcher.shows('common.watching')).toBeVisible();
  await watcher.button('online.leaveRoom').click(); // nothing to lose, so no question
  await expect(watcher.page).toHaveURL(/\/multi/);
});

/** The page gets the real answers of the server, with some of it changed. */
async function changeRooms(page: Page, some: () => object): Promise<void> {
  await page.route(/\/api\/(rooms|multi)\/[A-Z0-9]{5}(\?.*)?$/, async (route) => {
    const real = await route.fetch();
    await route.fulfill({ response: real, json: { ...((await real.json()) as object), ...some() } });
  });
}

test('what a room of two says at its rarer endings', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit()];
  const address = await openRoom(host, guest);
  await startGame(host, guest);
  const watcher = await visit({ lang: 'en-US' });
  let version = 1000;
  let changes: object = {};
  await changeRooms(watcher.page, () => {
    version += 1; // or the page would keep the newer one
    return { version, ...changes };
  });
  await join(watcher, address);
  for (const [ending, words] of [
    [{ winner: 0, reason: 'draw' }, watcher.text('common.drawBoardIsFull')],
    [{ winner: 1, reason: 'time' }, 'White ran out of time'],
    [{ winner: 2, reason: 'resign' }, 'Black resigned'],
  ] as const) {
    changes = { status: 'finished', turn: 1, ...ending };
    await expect(watcher.status).toContainText(words);
    await expect(watcher.status).toHaveClass(/over/);
  }
});

test('what a room for more says of clocks, skipped turns and players who are gone', async ({ visit }) => {
  const [host, second, third] = [await visit(), await visit(), await visit()];
  await host.page.goto('/multi?online=1');
  await host.page.locator('.player-count-options button').first().click();
  await host.startButton.click();
  await expect(host.board).toBeVisible();
  await host.pause();
  let version = 1000;
  let changes: object = {};
  await changeRooms(host.page, () => {
    version += 1;
    return { version, ...changes };
  });
  for (const visitor of [second, third]) await join(visitor, host.page.url());
  const cards = host.page.locator('.player');

  changes = {
    status: 'playing',
    turn: 3,
    out: [2],
    skipped: 2,
    clock: [0, 60_000, 0, 60_000],
    online: [false, true, false, true],
    ready: [],
    first: 1,
  };
  await expect(cards.nth(1)).toContainText(host.text('common.outOfTime'));
  await expect(host.page.locator('.room-footer')).toContainText('2 turns');
  await expect(host.shows('multiplayer.yourClockRunsOnYour')).toBeVisible();
  await expect(cards.nth(1).locator('.dot:not(.on)')).toHaveCount(1);

  changes = { ...changes, clock: null };
  await expect(cards.nth(1)).toContainText(host.text('multiplayer.withdrew'));
  changes = { ...changes, turn: 1, out: [], clock: [0, 0, 60_000, 60_000] };
  await expect(host.shows('multiplayer.timeIsUpWaitingFor')).toBeVisible();
  await expect(host.boardToPlay).toHaveCount(0);
  for (const [ending, words] of [
    [{ winner: 0, reason: 'draw' }, host.text('common.drawBoardIsFull')],
    [{ winner: 1, reason: 'last' }, host.text('multiplayer.lastPlayerRemaining')],
    [{ winner: 2, reason: 'time' }, host.text('multiplayer.lastOpponentRanOutOf')],
    [{ winner: 3, reason: 'five' }, host.text('common.fiveInRow')],
  ] as const) {
    changes = { status: 'finished', out: [], ...ending };
    await expect(host.status).toContainText(words);
  }
});
