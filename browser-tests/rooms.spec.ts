// Online rooms, played by several browser windows against the API on this machine.
import { API_URL } from './support/addresses.ts';
import { expectGoodLayout } from './support/look.ts';
import { join, openRoom, startGame, whoseTurn } from './support/room.ts';
import { expect, test } from './support/visitor.ts';
import type { Visitor } from './support/visitor.ts';

test('the API under test keeps rooms in memory and has no real model', async ({ request }) => {
  const health = await (await request.get(`${API_URL}/api/health`)).json();
  expect(health).toMatchObject({ ok: true, store: 'memory', env: 'local', vision: 'mock' });
});

test('two friends play a whole game in two languages while a third watches', async ({ visit }) => {
  test.slow();
  const [host, guest, watcher] = [
    await visit({ lang: 'th', size: [390, 844], finger: true }),
    await visit({ lang: 'ja' }),
    await visit({ lang: 'fa', size: [667, 375] }),
  ];
  const address = await openRoom(host, guest);
  const [first, second] = await startGame(host, guest);
  await join(watcher, address);
  await expect(watcher.boardToPlay).toHaveCount(0);

  await first.place(112);
  for (const visitor of [first, second, watcher]) await expect(visitor.stones).toHaveCount(1);

  await test.step('undo: refused, then accepted', async () => {
    await first.button('online.askToUndo').click();
    await second.button('online.decline').click();
    await first.button('online.askToUndo').click();
    await expect(second.stones).toHaveCount(1);
    await second.button('online.accept').click();
    await expect(second.stones).toHaveCount(0);
    await first.place(112);
  });

  await test.step('a time-out hides the board and ends by itself', async () => {
    await expect(second.boardToPlay).toBeVisible();
    await second.button('online.askForTimeOut').click();
    await second.page.locator('input[type=range]').fill('5');
    await second.button('online.sendRequest').click();
    await first.button('online.accept').click();
    for (const visitor of [first, second]) await expect(visitor.page.locator('.pause-overlay')).toBeVisible();
    for (const visitor of [first, second]) await expect(visitor.page.locator('.pause-overlay')).toHaveCount(0);
  });

  await test.step('a reload keeps the seat', async () => {
    await second.page.reload();
    await second.place(127);
    await expect(first.stones).toHaveCount(2);
  });

  await test.step('five in a row ends the game for everybody', async () => {
    for (const [a, b] of [
      [113, 128],
      [114, 129],
      [115, 130],
    ]) {
      await first.place(a);
      await second.place(b);
    }
    await first.place(116);
    for (const visitor of [first, second, watcher]) {
      await expect(visitor.board.locator('.stone.win')).toHaveCount(5);
      await expect(visitor.status).toHaveClass(/over/);
    }
  });

  await test.step('the rematch swaps the colors', async () => {
    await second.button('online.askForRematch').click();
    await first.button('online.acceptRematch').click();
    await expect(second.boardToPlay).toBeVisible();
    await expect(first.boardToPlay).toHaveCount(0);
  });

  await test.step('leaving goes back to the lobby', async () => {
    await first.button('online.leaveRoom').click();
    await first.dialog.locator('input[type=checkbox]').check();
    await first.button('online.removeAndLeave').click();
    await expect(first.page).toHaveURL(/\/play/);
  });
});

test('a move without a network is not lost silently, and play goes on when it is back', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit({ lang: 'de' })];
  await openRoom(host, guest);
  const [first, second] = await startGame(host, guest);

  await first.page.context().setOffline(true);
  await first.place(112);
  await expect(first.shows('online.couldNotConnectPleaseTry')).toBeVisible();
  await expect(first.shows('common.connectionProblemRetrying')).toBeVisible();
  await expect(first.stones).toHaveCount(0);

  await first.page.context().setOffline(false);
  await expect(first.shows('common.connectionProblemRetrying')).toHaveCount(0);
  await first.place(112);
  await expect(second.stones).toHaveCount(1);
  await second.place(113);
  await expect(first.stones).toHaveCount(2);
});

test('a room code is found from the lobby in small letters, and an unknown one is explained', async ({ visit }) => {
  const [host, guest] = [await visit(), await visit({ lang: 'pl', size: [320, 568] })];
  const code = (await openRoom(host)).split('/').pop()!;
  await guest.page.goto('/play?online=1');
  await guest.page.locator('.code-input').fill(code.toLowerCase());
  await guest.button('common.join').click();
  await expect(guest.page).toHaveURL(new RegExp(`/room/${code}$`));

  await guest.page.goto('/room/ZZZZZ');
  await guest.button('online.joinRoom').click();
  await expect(guest.shows('common.roomNotFound')).toBeVisible();
  await expect(guest.board).toHaveCount(0);
});

for (const [path, lang] of [
  ['/play?online=1', 'th'],
  ['/multi?online=1', 'egy-Egyp'],
] as const)
  test(`${path}: the field takes an invite link and says what is wrong with a code`, async ({ visit }) => {
    const [host, guest] = [await visit(), await visit({ lang, size: [360, 640] })];
    const code = (await openRoom(host)).split('/').pop()!;
    const { page } = guest;
    await page.goto(path);
    const field = page.locator('.code-input');
    const join = guest.button('common.join');

    for (const wrong of ['K7P20', 'k7pi']) {
      await field.fill(wrong);
      await expect(guest.shows('common.roomCodesNeverContain')).toBeVisible();
      await expect(join).toBeDisabled();
    }
    await field.fill('https://example.invalid/');
    await expect(guest.shows('common.enter5CharacterCode')).toBeVisible();
    await expect(join).toBeDisabled();
    await field.fill('K7');
    await expect(page.getByRole('alert')).toHaveCount(0);

    // as "Copy link" gives it, in the middle of a message; both kinds of room are found from both pages
    await field.fill(`Come and play! http://localhost:4300/room/${code} Now`);
    await expect(field).toHaveValue(code);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await field.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/room/${code}$`));
  });

test('the way from the online page to a room for more than two', async ({ visit }) => {
  const host = await visit({ size: [390, 844], finger: true });
  const { page } = host;
  await page.goto('/play?online=1');
  await host.button('online.createRoomFor38Players').click();
  await expect(page).toHaveURL(/\/multi\?online=1$/);
  // the first card on a phone is the one that was asked for
  await expect(page.locator('.setup-grid > section').first()).toHaveClass(/online-card/);
  await host.pause();
  await page.locator('.online-card .btn.big').click();
  await expect(page).toHaveURL(/\/multi\/[A-Z2-9]{5}$/);
});

test('four of six seats start early, one withdraws and the others play on', async ({ visit }) => {
  test.slow();
  const players = [
    await visit({ lang: 'th', size: [390, 844], finger: true }),
    await visit({ lang: 'egy-Egyp' }),
    await visit({ lang: 'th-x-laisue', size: [667, 375], finger: true }),
    await visit({ lang: 'ka', size: [744, 1133] }),
  ];
  const [host] = players;
  await host.page.goto('/multi');
  await host.page.locator('.player-count-options button').filter({ hasText: '6' }).click();
  await host.page.locator('.online-card .btn').first().click();
  await expect(host.page).toHaveURL(/\/multi\/[A-Z0-9]{5}$/);
  for (const guest of players.slice(1)) await join(guest, host.page.url());
  for (const player of players) await player.button('online.readyButton').click();
  await host.pause(); // the start button takes the place of "Ready"
  await host.button('online.startWithPlayers', host.readyPanel).click(); // with four

  for (const [seat, point] of [112, 97, 82, 67].entries()) {
    const [mover] = await whoseTurn(players);
    expect(players.indexOf(mover)).toBe(seat);
    await mover.pause();
    await mover.place(point);
    for (const player of players) await expect(player.stones).toHaveCount(seat + 1);
  }

  await players[1].button('multiplayer.withdrawFromGame').click();
  await players[1].button('multiplayer.yesWithdraw').click();
  await host.place(113);
  await expect(players[2].boardToPlay).toBeVisible(); // the second seat is passed over
  await expect(players[1].boardToPlay).toHaveCount(0);
});

test('what a request or the end of a game asks for is on every screen', async ({ visit }) => {
  test.slow();
  const [host, guest] = [await visit({ lang: 'pl' }), await visit({ lang: 'de' })];
  await openRoom(host);
  await join(guest, host.page.url());
  const [first, second] = await startGame(host, guest);
  const screens = [
    [320, 568],
    [375, 667],
    [390, 844],
    [667, 375],
    [844, 390],
    [768, 1024],
    [951, 585],
    [1280, 800],
  ] as const;

  /** The button is on the screen and nothing lies over it; returns the width of the board on each screen. */
  const look = async (visitor: Visitor, key: string) => {
    const widths: number[] = [];
    for (const [width, height] of screens) {
      await visitor.page.setViewportSize({ width, height });
      const button = visitor.button(key);
      const onTop = () =>
        button.evaluate((e) => {
          const { left, top, width: w, height: h } = e.getBoundingClientRect();
          return [0.1, 0.5, 0.9].every((part) => e.contains(document.elementFromPoint(left + w / 2, top + h * part)));
        });
      await expect.poll(onTop, { message: `"${key}" at ${width} × ${height}` }).toBe(true);
      await expectGoodLayout(visitor.page, `${key} at ${width} × ${height}`);
      // the board takes its size a moment after the window
      await visitor.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      widths.push((await visitor.board.boundingBox())!.width);
    }
    return widths;
  };

  await first.place(112);
  await expect(second.stones).toHaveCount(1);
  const during = await look(first, 'common.resign');
  await first.button('online.askToUndo').click();
  await look(first, 'online.cancelRequest');
  await look(second, 'online.accept');
  await first.pause();
  await first.button('online.cancelRequest').click();
  await expect(second.button('online.accept')).toHaveCount(0);

  await second.button('common.resign').click();
  await look(second, 'online.yesResign');
  await second.pause();
  await second.button('online.yesResign').click();
  const after = await look(first, 'online.askForRematch');
  // the result can take a line more than whose turn it was
  during.forEach((width, i) => expect(after[i] / width, `the board at ${screens[i]}`).toBeGreaterThan(0.85));
  await first.pause();
  await first.button('online.askForRematch').click();
  await look(first, 'online.cancelRequest');
  await look(second, 'online.acceptRematch');
});
