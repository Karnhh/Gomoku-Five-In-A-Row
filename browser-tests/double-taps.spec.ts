// A quick double tap must not press the button that takes the place of the first one.
import { expect, test } from './support/visitor.ts';
import { openRoom, startGame } from './support/room.ts';

// A busy computer can pull the two taps more than 400 ms apart, and the site rightly takes them for
// separate ones. A fault of the site fails every time.
test.describe.configure({ retries: 2 });

for (const { how, ...options } of [
  { how: 'finger, phone on its side', finger: true, lang: 'pl', size: [667, 375] },
  { how: 'finger, phone', finger: true, lang: 'th', size: [375, 667] },
  { how: 'mouse', finger: false, lang: 'de', size: [1280, 800] },
] as const) {
  test(`in a game on this device (${how})`, async ({ visit }) => {
    const visitor = await visit(options);
    await visitor.page.goto('/play');
    await visitor.pressTwice(visitor.startButton);
    await expect(visitor.board).toBeVisible();
    await visitor.pause();
    await expect(visitor.board.locator('.stone.pending')).toHaveCount(0); // no point was marked

    // on the board it is the way to place a stone
    await visitor.place(112);
    await visitor.place(113);
    await expect(visitor.stones).toHaveCount(2);

    await visitor.pressTwice(visitor.button('common.newGame'));
    await expect(visitor.dialog).toBeVisible(); // "Leave game" was under the second tap
    await visitor.pause(); // a later tap counts again
    await visitor.button('common.keepPlaying', visitor.dialog).click();
    await expect(visitor.stones).toHaveCount(2);

    await visitor.pressTwice(visitor.button('common.undo')); // the same button twice: both count
    await expect(visitor.stones).toHaveCount(0);
  });

  test(`in an online room (${how})`, async ({ visit }) => {
    const [host, guest] = [await visit(options), await visit()];
    await openRoom(host, guest);

    await host.pressTwice(host.button('online.readyButton'));
    await expect(host.readyPanel.locator('.ready-confirmation')).toBeVisible();
    await host.page.waitForTimeout(1500); // the room is asked every second: it still says so
    await expect(host.readyPanel.locator('.ready-confirmation')).toBeVisible();
    await host.button('common.cancel', host.readyPanel).click();
    await expect(host.readyPanel.locator('.ready-confirmation')).toHaveCount(0);

    await host.pause();
    await startGame(host, guest);
    await host.button('common.resign').click();
    await host.button('online.yesResign').click();
    await host.pressTwice(host.button('online.askForRematch'));
    await expect(host.button('online.cancelRequest')).toBeVisible();
    await expect(guest.button('online.acceptRematch')).toBeVisible();
  });
}
