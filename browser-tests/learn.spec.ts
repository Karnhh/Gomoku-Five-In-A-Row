// The demos of the theory page and the puzzles, used until there is nothing left to press.
import { expectGoodLayout, settled } from './support/look.ts';
import { pattern } from './support/texts.ts';
import { expect, test } from './support/visitor.ts';

test('every demo of the theory page runs to its end', async ({ visit }) => {
  test.slow();
  const visitor = await visit({ size: [390, 844] });
  const { page } = visitor;
  await page.goto('/theory');
  await settled(page);

  const steps = visitor.button('common.next');
  expect(await steps.count()).toBeGreaterThan(2);
  for (const next of await steps.all()) {
    let pressed = 0;
    for (; pressed < 60 && (await next.isEnabled()); pressed += 1) await next.click();
    expect(pressed).toBeGreaterThan(1);
    await expect(next).toBeDisabled();
  }
  // the board reader ends with the board of the picture, read right
  await expect(
    visitor.shows('common.boardAsRead').or(page.getByLabel(visitor.shown('common.boardAsRead'))),
  ).toBeVisible();

  const experiments = ['learn.runExperiment', 'learn.thinkFor1Second'];
  for (const key of experiments) await visitor.button(key).click();
  for (const key of experiments) await expect(visitor.button(key)).toBeEnabled({ timeout: 30_000 });
  await expectGoodLayout(page, 'the theory page with every demo at its end');

  const diagram = page.locator('.arch');
  const step = visitor.button('boardReader.step', diagram);
  await visitor.button('boardReader.watchItWork', diagram).click();
  await expect(diagram.locator('.arch-ring.on')).toBeVisible();
  while (await step.isEnabled()) await step.click(); // stops the film and goes on by hand
  await expect(visitor.button('boardReader.watchAgain', diagram)).toBeVisible();
});

test('counts on the theory page are in the digits of the language', async ({ visit }) => {
  const visitor = await visit({ lang: 'fa' });
  const { page } = visitor;
  await page.goto('/theory');
  await settled(page);
  // by way of the list of contents: the sections in between get their size only when they are near
  await page.locator('a[href="#deepening"]').first().click();
  const think = visitor.button('learn.thinkFor1Second');
  await expect(think).toBeInViewport();
  await visitor.pause();
  await think.click();
  const table = page.locator('.data-table').filter({ hasText: visitor.text('learn.timeSoFarMs') });
  await expect(table).toBeVisible();
  await expect(think).toBeEnabled({ timeout: 30_000 });

  const depths = page.getByRole('group', { name: visitor.shown('learn.depth') }).locator('button');
  const counts = [
    ...(await depths.allTextContents()),
    ...(await page.locator('.big-compare .num').allTextContents()),
    ...(await table.locator('td:nth-child(-n + 3)').allTextContents()), // depth, positions and time
  ];
  expect(counts.length).toBeGreaterThan(7);
  for (const count of counts) expect(count).toMatch(/^[۰-۹٬]+$/);
});

// the longest words for "moves", "score" and "depth"
for (const lang of ['ss', 'ty', 'udm', 'te']) {
  test(`${lang}: what the experiments found fits the narrowest phone`, async ({ visit }) => {
    const visitor = await visit({ lang, size: [320, 568] });
    const { page } = visitor;
    await page.goto('/theory#deepening');
    await settled(page);
    const think = visitor.button('learn.thinkFor1Second');
    await visitor.pause();
    await think.click();
    await expect(page.locator('.data-table').filter({ hasText: visitor.text('learn.timeSoFarMs') })).toBeVisible();
    await expect(think).toBeEnabled({ timeout: 30_000 });
    await expectGoodLayout(page, 'the table of the experiment');
  });
}

test('every puzzle can be solved, shown and taken to the analysis board', async ({ visit }) => {
  const visitor = await visit({ size: [390, 844], finger: true });
  const { page } = visitor;
  await page.goto('/patterns');
  await settled(page);

  // Black F8 to I8: Black completes the five at E8. With White at E8 only J8 is left, and White blocks it.
  const [E8, J8, I9] = [109, 114, 98];
  for (const [id, answer] of Object.entries({ 'open-four': E8, four: J8 })) {
    const card = page.locator(`#${id}`);
    const board = card.locator('.goban');
    await visitor.tap(I9, board);
    await expect(card.getByRole('status')).toHaveText(visitor.shown('patterns.tryAnotherPoint'));
    await expect(card.locator('.mark')).toHaveCount(0);
    await visitor.tap(answer, board);
    await expect(card.getByRole('status')).toHaveText(pattern(`${visitor.text('patterns.correct')}{points}`));
    await expect(card.locator('.mark').first()).toBeVisible();
    await expect(visitor.button('patterns.retry', card)).toBeVisible();
  }

  const show = visitor.button('patterns.showAnswer');
  const left = await show.count();
  expect(left).toBeGreaterThan(3);
  for (let i = left; i > 0; i -= 1) {
    await visitor.pause(); // the next button can come to lie under the same finger
    await show.first().click();
    await expect(show).toHaveCount(i - 1);
  }
  await expectGoodLayout(page, 'the puzzles with their answers');

  // all answers at once, to read the page as a reference, and back
  await visitor.pause();
  await visitor.button('patterns.showAllAnswers').click();
  await expect(visitor.button('patterns.retry')).toHaveCount(0);
  await visitor.pause();
  await visitor.button('patterns.playAsPuzzles').click();
  await expect(visitor.button('patterns.retry')).toHaveCount(left + 2);

  await visitor.button('patterns.tryOnAnalysisBoard', page.locator('#open-four')).click();
  await expect(page).toHaveURL(/\/analyze/);
  await expect(visitor.stones).toHaveCount(7);
});

test('every demo goes back, to its end and to its start, and forgets what was tried', async ({ visit }) => {
  test.slow();
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/theory');
  await settled(page);
  for (const controls of await page
    .locator('.widget-controls')
    .filter({ has: visitor.button('common.back') })
    .all()) {
    const [back, next, restart] = ['common.back', 'common.next', 'common.restart'].map((key) =>
      visitor.button(key, controls),
    );
    await expect(back).toBeDisabled();
    await next.click();
    await next.click();
    await back.click();
    await expect(back).toBeEnabled();
    const skip = visitor.button('learn.skipToEnd', controls);
    if (await skip.count()) {
      await skip.click();
      await expect(next).toBeDisabled();
    }
    await restart.click();
    await expect(back).toBeDisabled();
  }

  const board = page.locator('.goban.playable').first();
  const stones = board.locator('.stone:not(.pending, .hover-ghost)');
  const before = await stones.count();
  for (const point of [140, 142, 144]) await visitor.tap(point, board);
  await expect(stones).toHaveCount(before + 3);
  const widget = page
    .locator('.widget')
    .filter({ has: visitor.button('common.reset') })
    .first();
  await visitor.button('common.undo', widget).click();
  await expect(stones).toHaveCount(before + 2);
  await visitor.button('common.reset', widget).click();
  await expect(stones).toHaveCount(before);

  const depths = page.getByRole('group', { name: visitor.shown('learn.depth') });
  await visitor.button('learn.runExperiment').click();
  await expect(visitor.shows('learn.everyMethodReturnsSameValue')).toBeVisible({ timeout: 30_000 });
  await depths.locator('button').first().click();
  await expect(page.locator('.bench')).toHaveCount(0); // it was the answer for another depth
  // the deepest one takes long: another choice ends it
  await depths.locator('button').last().click();
  await visitor.button('learn.runExperiment').click();
  await depths.locator('button').first().click();
  await expect(visitor.button('learn.runExperiment')).toBeEnabled();
  await expect(page.locator('.bench')).toHaveCount(0);
});

test('the boxes of the board reader explain themselves to a mouse, a tap and the keyboard', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/theory#neuro');
  await settled(page);
  const diagram = page.locator('.arch');
  const boxes = diagram.locator('button.anode');
  const bubble = diagram.locator('.arch-bubble');
  await boxes.first().scrollIntoViewIfNeeded();
  await boxes.first().hover();
  await expect(bubble).toBeVisible();
  const first = await bubble.innerText();
  await boxes.nth(3).click();
  await expect(boxes.nth(3)).toHaveAttribute('aria-pressed', 'true');
  await expect(bubble).not.toHaveText(first);
  await boxes.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(boxes.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(boxes.nth(3)).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Enter');
  await expect(boxes.nth(1)).toHaveAttribute('aria-pressed', 'false');

  // the explanation lies over the boxes below, so it goes when the reader turns to something else
  const isOpen = (yes: boolean) => expect(bubble).toHaveClass(yes ? /\bon\b/ : /^(?!.*\bon\b)/);
  await boxes.nth(3).click();
  await isOpen(true);
  await page.keyboard.press('Escape');
  await isOpen(false);
  await boxes.nth(3).click();
  await isOpen(true);
  await page.locator('#neuro h2').click();
  await isOpen(false);
  await expect(boxes.nth(3)).toHaveAttribute('aria-pressed', 'false');

  await visitor.button('boardReader.watchItWork', diagram).click();
  await visitor.pause(); // the same button has another name now
  await visitor.button('boardReader.pause', diagram).click();
  await expect(visitor.button('boardReader.resume', diagram)).toBeVisible();
  await visitor.pause();
  await visitor.button('boardReader.resume', diagram).click();
  await page.evaluate(() => scrollTo(0, 0)); // out of sight it does not go on
  await expect(visitor.button('boardReader.resume', diagram)).toHaveCount(1);
});
