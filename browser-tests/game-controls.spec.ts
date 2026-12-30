// The settings before a game on this device, and the buttons during one.
import { drawnGame } from '@gomoku/shared/testDraw';
import { expect, test } from './support/visitor.ts';

test('the settings of a game against the bot are used and stay for the next one', async ({ visit }) => {
  const visitor = await visit({ lang: 'th' });
  const { page } = visitor;
  await page.goto('/play?bot=1');
  const settings = page.locator('.game-settings');
  await visitor.button('play.veryHard').click();
  await settings.locator('summary').click();
  await visitor.button('play.botFirst').click();
  await settings.getByRole('group').nth(1).locator('button').first().click(); // no clock
  await visitor.startGame();
  await expect(page.locator('.player .clock')).toHaveCount(0);
  await expect(visitor.stones).toHaveCount(1); // the bot went first
  await expect(visitor.button('common.undo')).toBeDisabled(); // that is not the visitor's move
  await visitor.place(97);
  await expect(visitor.stones).toHaveCount(3);
  await visitor.button('common.undo').click(); // the answer goes as well
  await expect(visitor.stones).toHaveCount(1);
  await visitor.button('common.resign').click();
  await expect(visitor.status).toHaveClass(/over/);
  await expect(visitor.button('common.resign')).toBeDisabled();
  await visitor.pause();
  await visitor.button('common.newGame').click();
  await expect(visitor.status).not.toHaveClass(/over/);
  await expect(visitor.stones).toHaveCount(1); // the bot goes first again
});

test('a bot whose engine fails says so, and moves when it is asked again', async ({ visit }) => {
  const visitor = await visit({ reportsErrors: true });
  const { page } = visitor;
  await page.addInitScript(() => {
    const Engine = window.Worker;
    let failures = 1;
    window.Worker = class extends Engine {
      override postMessage(message: unknown) {
        if (failures-- > 0) setTimeout(() => this.onerror?.(new ErrorEvent('error')));
        else super.postMessage(message);
      }
    };
  });
  await page.goto('/play?bot=1');
  await page.locator('.game-settings summary').click();
  await visitor.button('play.botFirst').click();
  await visitor.startGame();
  await expect(visitor.status).toHaveText(visitor.shown('play.botCouldNotFindMove'));
  await visitor.button('play.retryBotMove').click();
  await expect(visitor.stones).toHaveCount(1);
  await expect(visitor.button('play.retryBotMove')).toHaveCount(0);
});

test('two friends: one tap instead of two, advice with another time, and one of them gives up', async ({ visit }) => {
  const visitor = await visit({ size: [390, 844], finger: true });
  const { page } = visitor;
  await page.goto('/play');
  await page.locator('.game-settings summary').click();
  await page
    .locator('label', { hasText: visitor.shown('common.tapTwiceToConfirmMove') })
    .locator('input')
    .uncheck();
  await visitor.startGame();
  await visitor.mark(112);
  await expect(visitor.stones).toHaveCount(1);

  const advice = page.locator('.hint-box');
  await advice.locator('input[type=checkbox]').first().check();
  await expect(advice.locator('.hint-peek')).toHaveText(/^[A-O]\d{1,2}/); // the folded row of a phone
  await advice.locator('.hint-more').click();
  await expect(advice).toHaveClass(/open/);
  await advice.locator('.think-settings summary').click();
  await advice.locator('.think-settings button').first().click();
  await expect(advice.locator('.hint-line b')).toHaveText(/^[A-O]\d{1,2}$/);
  await advice.locator('.hint-more').click();
  await expect(advice).not.toHaveClass(/open/);

  await visitor.button('common.resign').click();
  await expect(visitor.status).toHaveClass(/over/);
  await expect(page.locator('a[href^="/analyze?"]')).toBeVisible();
});

test('three players take stones back, hide their numbers and are asked before the game is lost', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/multi');
  await page.locator('.player-count-options button').first().click();
  await visitor.startGame();
  for (const point of [112, 113, 114]) await visitor.place(point);
  await expect(visitor.stones).toHaveCount(3);
  await visitor.button('common.undo').click();
  await expect(visitor.stones).toHaveCount(2);
  await expect(page.locator('.player.active .chip-stone')).toHaveAttribute('data-seat', '3');

  const numbers = visitor.board.locator('.stone text');
  const shown = await numbers.count();
  await page
    .locator('.check input, label input[type=checkbox]')
    .nth(1)
    .setChecked(shown === 0);
  await expect(numbers).toHaveCount(shown ? 0 : 2);

  await visitor.button('common.newGame').click();
  await expect(visitor.dialog).toBeVisible();
  await page.keyboard.press('Escape'); // the same as "Keep playing"
  await expect(visitor.dialog).toHaveCount(0);
  await expect(visitor.stones).toHaveCount(2);
  await visitor.button('common.newGame').click();
  await visitor.button('common.leaveGame', visitor.dialog).click();
  await expect(visitor.stones).toHaveCount(0);
});

test('closing the window during a game is asked about, afterwards it is not', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/play');
  const isAskedAbout = () =>
    page.evaluate(() => {
      const event = new Event('beforeunload', { cancelable: true });
      return !window.dispatchEvent(event);
    });
  expect(await isAskedAbout()).toBe(false);
  await visitor.startGame();
  await visitor.place(112);
  expect(await isAskedAbout()).toBe(true);
  await visitor.button('common.resign').click();
  await expect(visitor.status).toHaveClass(/over/);
  expect(await isAskedAbout()).toBe(false);
});

for (const [path, players] of [
  ['/play', 2],
  ['/multi', 5],
] as const) {
  test(`${path}: a board that fills up without five is a draw`, async ({ visit }) => {
    const visitor = await visit();
    const { page } = visitor;
    await page.goto(path);
    if (players === 5) await page.locator('.player-count-options button').nth(2).click();
    await page.locator('.game-settings summary').click();
    const tapTwice = page.locator('label', { hasText: visitor.shown('common.tapTwiceToConfirmMove') });
    await tapTwice.locator('input').uncheck();
    await visitor.startGame();
    // with the keyboard, which goes from the point of one move to that of the next
    await page.evaluate(async (cells) => {
      const board = document.querySelector<HTMLElement>('.goban')!;
      board.focus();
      const press = async (key: string, times = 1) => {
        for (let i = 0; i < times; i += 1) {
          board.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
          await new Promise((done) => {
            setTimeout(done);
          });
        }
      };
      let [row, col] = [7, 7]; // the keyboard starts in the middle
      for (const cell of cells) {
        const [nextRow, nextCol] = [Math.floor(cell / 15), cell % 15];
        await press(nextRow < row ? 'ArrowUp' : 'ArrowDown', Math.abs(nextRow - row));
        await press(nextCol < col ? 'ArrowLeft' : 'ArrowRight', Math.abs(nextCol - col));
        await press('Enter');
        [row, col] = [nextRow, nextCol];
      }
    }, drawnGame(players));
    await expect(visitor.stones).toHaveCount(225);
    await expect(visitor.status).toHaveText(visitor.shown('common.drawBoardIsFull'));
    await visitor.button('common.undo').click();
    await expect(visitor.stones).toHaveCount(224);
    await expect(visitor.status).not.toHaveClass(/over/);
  });
}

test('advice can be stopped, and says when it failed', async ({ visit }) => {
  const visitor = await visit({ reportsErrors: true });
  const { page } = visitor;
  await page.addInitScript(() => {
    const Engine = window.Worker;
    Object.assign(window, { isBroken: false });
    window.Worker = class extends Engine {
      override postMessage(message: unknown) {
        const { isBroken } = window as unknown as { isBroken: boolean };
        if (isBroken) setTimeout(() => this.onerror?.(new ErrorEvent('error')));
        else super.postMessage(message);
      }
    };
  });
  const setBroken = (isBroken: boolean) =>
    page.evaluate((value) => Object.assign(window, { isBroken: value }), isBroken);
  await page.goto('/play');
  await visitor.startGame();
  const box = page.locator('.hint-box');
  await box.locator('input[type=checkbox]').first().check();
  await box.locator('.think-settings summary').click();
  await box.locator('.think-settings button').last().click(); // the longest time
  await box.locator('.thinking button').click();
  await expect(box.locator('.thinking')).toHaveClass(/done/);

  await setBroken(true);
  await visitor.place(112);
  await expect(box.locator('.notice')).toBeVisible();
  await setBroken(false);
  await box.locator('.notice button').click();
  await expect(box.locator('.notice')).toHaveCount(0);
  await expect(box.locator('.hint-line b')).toHaveText(/^[A-O]\d{1,2}$/);
});
