// The analysis page: setting a position up, taking the engine's advice, and walking through its tree.
import { expect, test } from './support/visitor.ts';
import type { Visitor } from './support/visitor.ts';

/** The buttons that say what a tap on the board does: in turns, black, white, take away. */
const brush = ({ page }: Visitor, nth: number) =>
  page.locator('.board-tools.top .choices, .board-tools.top [role=group]').last().locator('button').nth(nth);

test('a position is set up with every tool, and undone step by step', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/analyze');
  await brush(visitor, 1).click();
  for (const point of [112, 113, 114]) await visitor.tap(point, visitor.board);
  await expect(visitor.board.locator('.stone.black, .stone.b')).toHaveCount(3);
  await brush(visitor, 2).click();
  await visitor.tap(113, visitor.board); // white over black
  await visitor.tap(97, visitor.board);
  await expect(visitor.stones).toHaveCount(4);
  await brush(visitor, 3).click();
  await visitor.tap(112, visitor.board);
  await visitor.tap(0, visitor.board); // nothing is there, so nothing happens
  await expect(visitor.stones).toHaveCount(3);

  const chip = page.locator('.turn-chip');
  const before = await chip.innerText();
  await visitor.button('common.swapTurn').click();
  await expect(chip).not.toHaveText(before);

  const undo = visitor.button('analyze.undo');
  for (let i = 0; i < 7; i += 1) await undo.click();
  await expect(visitor.stones).toHaveCount(0);
  await expect(undo).toBeDisabled();

  await visitor.button('analyze.boardTools').click();
  await expect(visitor.button('analyze.clearBoard')).toBeDisabled();
  await visitor.button('common.sample').click();
  await expect(visitor.stones).toHaveCount(8);
  await visitor.button('analyze.clearBoard').click();
  await expect(visitor.stones).toHaveCount(0);
});

test('a finished position gets no advice but says why, also when it came with a link', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/analyze?b=D8.E8.F8.G8.H8&w=D9.E9.F9.G9&t=2');
  const news = page.locator('.analyze-side .callout');
  await expect(news).toContainText(visitor.text('analyze.openBoardToolsAndClear')); // nothing to undo here
  await expect(visitor.board.locator('.stone.win')).toHaveCount(5);
  await expect(visitor.button('common.swapTurn')).toBeDisabled();
  await visitor.tap(112, visitor.board); // takes a stone of the five away
  await expect(news).toHaveCount(0);
  await expect(page.locator('.analyze-side .tree-actions .btn').first()).toHaveText(/[A-O]\d{1,2}/);

  await visitor.button('analyze.undo').click();
  await expect(news).toContainText(visitor.text('analyze.openBoardToolsAndClear'));
  await visitor.button('analyze.gameTree').click();
  await expect(page.locator('.subtree')).toHaveCount(0);
});

test('advice for one side, for the other and for both, and each way to play it', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/analyze');
  await expect(page.locator('.best-move')).toHaveText('H8');
  await page.locator('.result-block .btn.start').click();
  await expect(visitor.stones).toHaveCount(1);

  // Black is advised, and it is White's turn now
  const suggested = page.locator('.analyze-side .tree-actions .btn');
  await expect(suggested.first()).toHaveText(/[A-O]\d{1,2}/);
  await suggested.first().click();
  await expect(visitor.stones).toHaveCount(2);

  await page.locator('.analyze-side .advisor details').nth(1).locator('summary').click();
  const row = page.locator('.move-list button').nth(1);
  await expect(row).toBeEnabled();
  await row.click();
  await expect(visitor.stones).toHaveCount(3);

  await expect(suggested).toHaveCount(3);
  await suggested.nth(1).click(); // "Switch to White"
  await expect(page.locator('.best-move')).toHaveText(/^[A-O]\d{1,2}$/);
  await visitor.pause();
  await visitor.tap(0, visitor.board);
  await suggested.nth(2).click(); // "Advise both sides"
  await expect(page.locator('.best-move')).toHaveText(/^[A-O]\d{1,2}$/);
  await expect(visitor.board.locator('.heat')).not.toHaveCount(0);

  await page.locator('.options > summary').click();
  await page.locator('.options input[type=checkbox]').uncheck();
  await expect(visitor.board.locator('.heat')).toHaveCount(0);
  await page.locator('.options button').last().click(); // the longest time, which can be cut short
  await page.locator('.advisor .thinking button, .advisor .thinking-row button').first().click();
  await expect(page.locator('.best-move')).toHaveText(/^[A-O]\d{1,2}$/);
});

test('the game tree is walked with the keyboard, and a line in it can be played', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/analyze?b=H8.I9.G9.H10&w=H9.G8.J10.I8&t=1');
  await visitor.button('analyze.gameTree').click();
  const nodes = page.locator('.subtree .tnode');
  await expect(nodes.first()).toBeVisible();
  await expect(page.locator('.subtree [tabindex="0"]')).toHaveCount(1); // one stop for the whole tree
  await page.locator('.subtree [tabindex="0"]').focus();
  const place = () =>
    page.evaluate(() => [...document.querySelectorAll('.subtree .tnode')].indexOf(document.activeElement!));
  for (const [key, expected] of [
    ['ArrowUp', 0],
    ['ArrowDown', 1],
    ['ArrowRight', 2],
    ['ArrowLeft', 1],
    ['ArrowDown', 5],
    ['ArrowUp', 1],
    ['a', 1],
    ['Control+ArrowRight', 1],
    ['Home', 0],
    ['ArrowLeft', 0],
  ] as const) {
    await page.keyboard.press(key);
    expect(await place(), key).toBe(expected);
  }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('.tree-actions .mono')).toHaveText(/^[A-O]\d{1,2} → [A-O]\d{1,2}$/);
  await expect(visitor.board.locator('.ghost, .stone.pending')).not.toHaveCount(0);
  await visitor.button('analyze.clearPath', page.locator('.tree-actions')).click();
  await expect(page.locator('.tree-actions .mono')).toHaveCount(0);

  await page.locator('.subtree [tabindex="0"]').focus();
  await page.keyboard.press(' ');
  await visitor.button('analyze.followAndExpand').click();
  await expect(visitor.stones).toHaveCount(10);
  await page.locator('.panel-head button').last().click(); // the widest tree
  await expect(nodes).toHaveCount(43);
});

test('what a picture left to check is ticked off point by point, or all at once', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/analyze');
  for (const how of ['tap', 'button']) {
    await visitor.button('analyze.photo').click();
    await page.locator('input[type=file]').first().setInputFiles('../experiments/vision/sample-mock.png');
    await visitor.button('photo.readBoard').click();
    await visitor.button('photo.useThisBoard').click();
    const marks = page.locator('.workspace .mark.suspect');
    await expect(marks).toHaveCount(1);
    await visitor.pause();
    if (how === 'tap') {
      await brush(visitor, 2).click();
      await visitor.tap(111, visitor.board); // G8 is white already: the same color again takes it away
    } else {
      await visitor.button('analyze.allChecked').click();
      await expect(visitor.stones).toHaveCount(12);
    }
    await expect(marks).toHaveCount(0);
    await expect(page.locator('.analyze-page > .callout')).toHaveCount(0);
  }
});
