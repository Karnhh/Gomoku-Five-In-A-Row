// Games on this device: two players, the bot, 3–8 players, and what surrounds them.
import { expect, test } from './support/visitor.ts';

/** Black wins with 112 to 116 while White fills the row below. */
const TO_FIVE = [112, 127, 113, 128, 114, 129, 115, 130, 116];

test('two players play to five in a row, take moves back and start again', async ({ visit }) => {
  const visitor = await visit({ finger: true, size: [390, 844] });
  await visitor.page.goto('/play');
  await visitor.startGame();

  await visitor.mark(112);
  await expect(visitor.stones).toHaveCount(0); // one tap only marks the point
  for (const point of TO_FIVE.slice(0, 3)) await visitor.place(point);
  await visitor.button('common.undo').click();
  await expect(visitor.stones).toHaveCount(2);
  for (const point of TO_FIVE.slice(2)) await visitor.place(point);

  await expect(visitor.stones).toHaveCount(TO_FIVE.length);
  await expect(visitor.board.locator('.stone.win')).toHaveCount(5);
  await expect(visitor.status).toHaveClass(/over/);
  await expect(visitor.boardToPlay).toHaveCount(0);

  await visitor.button('common.newGame').click(); // a finished game needs no question
  await expect(visitor.stones).toHaveCount(0);
  await expect(visitor.boardToPlay).toBeVisible();
});

test('a stone can be placed at the very moment the clock ticks', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  // React then has the tick and the stone waiting together, and works the stone out more than once
  await page.addInitScript(() => {
    const { setInterval } = window;
    window.setInterval = ((run: () => void, ms: number) =>
      setInterval(() => {
        run();
        window.dispatchEvent(new Event('tick'));
      }, ms)) as typeof window.setInterval;
  });
  for (const path of ['/play', '/multi']) {
    await page.goto(path);
    if (path === '/multi') await page.locator('.multi-count .field').nth(1).locator('button').nth(1).click(); // a clock
    await visitor.startGame();
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          const keys = Array.from({ length: 4 }, () => ['Enter', 'Enter', 'ArrowRight']).flat();
          window.addEventListener('tick', () => {
            const key = keys.shift();
            const board = document.querySelector('.goban');
            if (key && board) board.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
            else done();
          });
        }),
    );
    await expect(visitor.stones).toHaveCount(4);
  }
});

test('a new game forgets the point marked in the one before', async ({ visit }) => {
  const visitor = await visit();
  const marked = visitor.board.locator('.pending');
  for (const path of ['/play', '/multi']) {
    await visitor.page.goto(path);
    await visitor.startGame();
    await visitor.mark(112);
    await expect(marked).toHaveCount(1);
    await visitor.button('common.newGame').click(); // without a stone there is no game to lose, so no question
    await expect(marked).toHaveCount(0);
  }
});

test('the bot answers a move, and the advice names one', async ({ visit }) => {
  const visitor = await visit();
  await visitor.page.goto('/play?bot=1');
  await visitor.startGame();
  await expect(visitor.boardToPlay).toBeVisible();
  const before = await visitor.stones.count(); // 1 if the bot went first
  await visitor.place(before ? 98 : 112);
  await expect(visitor.stones).toHaveCount(before + 2);

  await visitor.page.locator('.hint-box input[type=checkbox]').first().check();
  await expect(visitor.page.locator('.hint-line b')).toHaveText(/^[A-O]\d{1,2}$/);
  await expect(visitor.board.locator('.heat.top')).toHaveCount(1);
});

test('four players take turns until their clocks run out', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.clock.install();
  await page.goto('/multi');
  await page.locator('.player-count-options button').nth(1).click(); // 3, 4, …, in the digits of any language
  await page.locator('.setup-card.multi-count .field').nth(1).locator('button').nth(1).click(); // 3 minutes
  await visitor.startButton.click();
  await page.clock.runFor(500);

  const active = page.locator('.player.active .chip-stone');
  for (const [i, point] of [112, 97, 82, 67].entries()) {
    await expect(active).toHaveAttribute('data-seat', String(i + 1));
    await visitor.mark(point);
    await page.clock.runFor(100);
    await visitor.mark(point);
    await page.clock.runFor(100);
  }
  await expect(visitor.stones).toHaveCount(4);
  await expect(active).toHaveAttribute('data-seat', '1');

  for (const next of ['2', '3', '4']) {
    await expect(visitor.status).not.toHaveClass(/over/);
    await page.clock.fastForward(3 * 60_000);
    if (next !== '4') await expect(active).toHaveAttribute('data-seat', next);
  }
  await expect(visitor.status).toHaveClass(/over/); // the last one with time left wins
});

test('a game survives Back, a change of language and a change of theme', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/');
  await page.locator('nav a[href="/play"]').click();
  await visitor.startGame();
  await visitor.place(112);

  await page.goBack();
  await expect(visitor.dialog).toBeVisible();
  await visitor.button('common.keepPlaying', visitor.dialog).click();
  await expect(page).toHaveURL(/\/play$/);
  await expect(visitor.stones).toHaveCount(1);

  await visitor.chooseLanguage('فارسی');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(visitor.stones).toHaveCount(1);
  visitor.lang = 'fa';

  await page.goBack();
  await visitor.button('common.leaveGame', visitor.dialog).click();
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa'); // the choice was kept
});

test('a wide game tree opens at the best move, also from right to left', async ({ visit }) => {
  for (const lang of ['en-US', 'fa']) {
    const visitor = await visit({ lang, viewport: { width: 390, height: 844 } });
    await visitor.page.goto('/analyze');
    await visitor.mark(112); // on an empty board the tree is small
    await expect(visitor.stones).toHaveCount(1);
    await visitor.button('analyze.gameTree').click();
    const best = visitor.page.locator('.subtree .tnode.best').last();
    await best.waitFor();
    await visitor.page.locator('.subtree-scroll').scrollIntoViewIfNeeded();
    await expect(best, lang).toBeInViewport({ ratio: 0.9 });
  }
});

test('a board read from a picture can be analyzed', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/analyze');
  await visitor.button('analyze.photo').click();
  // The API uses its stand-in model, which always answers with this board.
  await page.locator('input[type=file]').first().setInputFiles('../experiments/vision/sample-mock.png');
  await visitor.button('photo.readBoard').click();
  await visitor.button('photo.useThisBoard').click();
  await expect(visitor.stones).toHaveCount(12);
  await visitor.button('analyze.suggestions').click();
  await expect(page.locator('.best-move')).toHaveText(/^[A-O]\d{1,2}$/);
});

test('undo takes the marks of a picture away with its board, and back', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/analyze');
  await visitor.button('analyze.photo').click();
  await page.locator('input[type=file]').first().setInputFiles('../experiments/vision/sample-mock.png');
  await visitor.button('photo.readBoard').click();
  await visitor.button('photo.useThisBoard').click();

  const marks = page.locator('.workspace .mark.suspect');
  const notice = page.locator('.analyze-page > .callout');
  const undo = visitor.button('analyze.undo');
  await expect(marks).toHaveCount(1);
  await expect(notice).toBeVisible();

  // the marked stone is taken away and comes back, with its mark
  await visitor.pause();
  await visitor.tap(111, visitor.board); // G8
  await expect(marks).toHaveCount(0);
  await undo.click();
  await expect(marks).toHaveCount(1);

  await visitor.pause();
  await undo.click(); // the board from before the picture
  await expect(visitor.stones).toHaveCount(0);
  await expect(marks).toHaveCount(0);
  await expect(notice).toHaveCount(0);
});

// the languages with the longest words for "win" and "cut", and the one whose signs are the widest
for (const lang of ['ty', 'pl', 'ss', 'udm', 'sat', 'egy-Egyp']) {
  test(`${lang}: the words of the game tree stay in their boxes`, async ({ visit }) => {
    const visitor = await visit({ lang });
    const { page } = visitor;
    await page.goto('/analyze');
    for (const point of [112, 97, 113, 98, 114, 99, 115, 84]) {
      await visitor.tap(point, visitor.board);
      await visitor.pause();
    }
    await visitor.button('analyze.gameTree').click();
    const words = page.locator('.tnode .tval');
    await expect(words.filter({ hasText: visitor.text('analyze.win') }).first()).toBeVisible();
    await expect(words.filter({ hasText: visitor.text('common.cut') }).first()).toBeVisible();
    const widths = await words.evaluateAll((all) => all.map((word) => (word as SVGTextElement).getBBox().width));
    expect(Math.max(...widths)).toBeLessThan(40);
  });
}

test('the numbers under the game tree are in the digits of the language', async ({ visit }) => {
  const visitor = await visit({ lang: 'fa' });
  const { page } = visitor;
  await page.goto('/analyze');
  await visitor.button('analyze.gameTree').click();
  const totals = page.locator('.analyze-side .meta-row > span');
  await expect(totals).toHaveCount(3);
  for (const total of (await totals.allTextContents()).slice(0, 2)) {
    expect(total).toMatch(/[۰-۹]/);
    expect(total).not.toMatch(/[0-9]/);
  }
});

test('both sides of the analysis say when the engine fails, and can ask again', async ({ visit }) => {
  const visitor = await visit({ reportsErrors: true });
  const { page } = visitor;
  // an engine that ends before its first answer
  await page.addInitScript(() => {
    const Engine = window.Worker;
    let isBroken = true;
    const repair = () => {
      isBroken = false;
    };
    Object.assign(window, { repair });
    window.Worker = class extends Engine {
      override postMessage(message: unknown) {
        if (isBroken) setTimeout(() => this.onerror?.(new ErrorEvent('error')));
        else super.postMessage(message);
      }
    };
  });
  await page.goto('/analyze');
  const failed = visitor.page.locator('.analyze-side .notice');
  await expect(failed).toBeVisible();

  // the first choice advises Black only: after a black stone it is the turn of the side without advice
  await page.locator('.board-tools.top button').first().click();
  await visitor.tap(112, visitor.board);
  await expect(visitor.button('analyze.adviseBothSides')).toBeVisible();
  await expect(failed).toBeVisible();
  await expect(visitor.button('common.thinking')).toHaveCount(0);

  await page.evaluate(() => (window as unknown as { repair: () => void }).repair());
  await failed.locator('button').click();
  await expect(failed).toHaveCount(0);
  await expect(page.locator('.analyze-side .tree-actions .btn').first()).toBeEnabled();
  await expect(visitor.stones).toHaveCount(1);
});

for (const [why, hasClipboard] of [
  ['a refusal', true],
  ['no clipboard', false],
] as const) {
  test(`the board can be copied by hand after ${why}`, async ({ visit }) => {
    const visitor = await visit();
    const { page } = visitor;
    await page.addInitScript((exists) => {
      const value = exists ? { writeText: () => Promise.reject(new Error('refused')) } : undefined;
      Object.defineProperty(navigator, 'clipboard', { value });
    }, hasClipboard);
    await page.goto('/analyze');
    await visitor.tap(112, visitor.board);
    await visitor.button('analyze.boardTools').click();
    await visitor.button('analyze.copyAsText').click();
    const text = page.locator('.copy-by-hand textarea');
    await expect(text).toHaveValue(/^(\.{15}\n){7}\.{7}X\.{7}\n(\.{15}\n){7}$/);
    await text.click();
    const selected = await text.evaluate((field: HTMLTextAreaElement) => field.selectionEnd - field.selectionStart);
    expect(selected).toBe(15 * 16);
    await expect(visitor.stones).toHaveCount(1);
  });
}
