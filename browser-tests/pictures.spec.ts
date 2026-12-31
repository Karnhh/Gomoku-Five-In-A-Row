// The ways to bring a picture of a board to the page, and what the page says when it is not read.
import type { Page } from '@playwright/test';
import { API_URL } from './support/addresses.ts';
import { expect, test } from './support/visitor.ts';
import type { Visitor, VisitorOptions } from './support/visitor.ts';

const SAMPLE = '../experiments/vision/sample-mock.png';

const chosen = (page: Page) => page.locator('.ns-drop img');
const notice = (page: Page) => page.locator('.ns-card .notice');

/** Opens the import card. */
async function openCard(visit: (options?: VisitorOptions) => Promise<Visitor>, options?: VisitorOptions) {
  const visitor = await visit(options);
  await visitor.page.goto('/analyze');
  await visitor.button('analyze.photo').click();
  return visitor;
}

/** Gives a file to an element of the page like a hand that lets it fall there, or like a paste. */
const give = (page: Page, how: 'drop' | 'paste', onto: string, type = 'image/png') =>
  page.evaluate(
    async ([event, selector, mime]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 300, height: 300 });
      canvas.getContext('2d')!.fillRect(0, 0, 300, 300);
      const picture = await new Promise<Blob>((done) => {
        canvas.toBlob((blob) => done(blob!));
      });
      const data = new DataTransfer();
      data.items.add(new File([picture], 'board', { type: mime }));
      const init = { bubbles: true, cancelable: true };
      const sent =
        event === 'drop'
          ? new DragEvent('drop', { ...init, dataTransfer: data })
          : new ClipboardEvent('paste', { ...init, clipboardData: data });
      document.querySelector(selector)!.dispatchEvent(sent);
    },
    [how, onto, type] as const,
  );

test('a picture can be dropped on the card or on the page, or pasted', async ({ visit }) => {
  const visitor = await openCard(visit);
  const { page } = visitor;
  await expect(visitor.shows('photo.dropPictureHerePasteOne')).toBeVisible();
  await give(page, 'paste', 'body');
  await expect(chosen(page)).toBeVisible();
  const first = await chosen(page).getAttribute('src');
  await page.locator('input[type=file]').first().setInputFiles(SAMPLE);
  await expect(chosen(page)).not.toHaveAttribute('src', first!);
  await give(page, 'drop', '.ns-drop');
  await expect(chosen(page)).toHaveAttribute('src', first!);

  await visitor.button('analyze.suggestions').click();
  await give(page, 'drop', '.workspace'); // the page opens the card by itself
  await expect(chosen(page)).toBeVisible();
  await expect(visitor.button('photo.readBoard')).toBeEnabled();
});

test('a file that is no picture is refused with a reason, and the next one is taken', async ({ visit }) => {
  const visitor = await openCard(visit);
  const { page } = visitor;
  const files = page.locator('input[type=file]').first();
  for (const file of [
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') },
    { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('no picture either') },
  ]) {
    await files.setInputFiles(file);
    await expect(notice(page)).toHaveText(visitor.shown('photo.thisFileCouldNotBe'));
    await expect(visitor.button('photo.readBoard')).toBeDisabled();
    await files.setInputFiles(SAMPLE);
    await expect(chosen(page)).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
  }
});

test('a board can be read again from the picture cut down to it, and both readings are compared', async ({ visit }) => {
  const visitor = await openCard(visit, { lang: 'th' });
  const { page } = visitor;
  await page.locator('input[type=file]').first().setInputFiles(SAMPLE);
  await visitor.button('photo.readBoard').click();
  const crop = visitor.button('photo.cropToBoardAndRead');
  const whole = await chosen(page).getAttribute('src');
  await crop.click();
  await expect(visitor.shows('photo.theyAgreeOnEveryPoint')).toBeVisible();
  await expect(crop).toHaveCount(0);
  await expect(chosen(page)).not.toHaveAttribute('src', whole!);
  await page.locator('.ns-more > summary').click();
  await expect(visitor.shows('photo.readingPictureCroppedToBoard')).toBeVisible();
  await expect(visitor.shows('photo.reasonsInEnglish')).toBeVisible();
  await expect(page.locator('.ns-attempts > li')).toHaveCount(3);
});

test('every way to fail has its own words, and the picture stays for another try', async ({ visit }) => {
  const visitor = await openCard(visit);
  const { page } = visitor;
  await page.locator('input[type=file]').first().setInputFiles(SAMPLE);
  const read = visitor.button('photo.readBoard');
  for (const [status, words] of [
    [429, 'photo.everyModelIsRateLimited'],
    [451, 'photo.readingPicturesIsNotAvailable'],
    [500, 'photo.weCouldntReadThisPicture'],
    [502, 'photo.weCouldntReadThisPicture'],
    [503, 'photo.everyModelIsBusyOr'],
    [504, 'photo.itTookTooLongTry'],
    [200, 'photo.weCouldntReadThisPicture'], // an answer that is none
    ['lost', 'common.couldNotReachServerCheck'],
  ] as const) {
    await page.route(`${API_URL}/api/vision/read`, (route) =>
      status === 'lost'
        ? route.abort()
        : route.fulfill({ status, json: { error: '?' }, headers: { 'Access-Control-Allow-Origin': '*' } }),
    );
    await read.click();
    await expect(notice(page), String(status)).toHaveText(visitor.shown(words));
    await expect(chosen(page)).toBeVisible();
    await page.unroute(`${API_URL}/api/vision/read`);
  }
  await read.click();
  await expect(notice(page)).toHaveCount(0);
  await expect(visitor.button('photo.useThisBoard')).toBeVisible();
});

test('a reading without a board, or with a finished game, says so', async ({ visit }) => {
  const visitor = await openCard(visit);
  const { page } = visitor;
  await page.locator('input[type=file]').first().setInputFiles(SAMPLE);
  const attempt = { raw: '{}', feedback: null, model: 'm', errors: ['no corners'], failedGate: 1 };
  const nothing = {
    board: null,
    toMove: null,
    winner: null,
    suspects: [],
    disagreements: null,
    reading: { board: null, corners: null, stones: [], attempts: [attempt, attempt, attempt] },
  };
  let reply: object = nothing;
  await page.route(`${API_URL}/api/vision/read`, async (route) => {
    const real = await route.fetch();
    await route.fulfill({ response: real, json: { ...((await real.json()) as object), ...reply } });
  });
  await visitor.button('photo.readBoard').click();
  await expect(page.locator('.ns-result .notice')).toHaveText(visitor.shown('photo.boardCouldNotBeReadFromThis'));
  await expect(visitor.button('photo.useThisBoard')).toHaveCount(0);
  await expect(page.locator('.ns-more')).toHaveAttribute('open', '');

  reply = { winner: 1, toMove: null, disagreements: 2 };
  await visitor.button('photo.readBoard').click();
  await expect(visitor.button('photo.useThisBoard')).toBeVisible();
  await expect(page.locator('.ns-final-info')).toContainText('already has five');
  await expect(visitor.shows('photo.theyDisagreeOnPointPoints')).toHaveCount(0); // it has a number in it
  await expect(page.locator('.ns-final-info')).toContainText('2 points');
});

test('the card says when pictures cannot be read here, and looks again when asked', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  let health: object | null = { ok: true, vision: 'off' };
  await page.route(`${API_URL}/api/health`, (route) => {
    const headers = { 'Access-Control-Allow-Origin': '*' };
    return health ? route.fulfill({ json: health, headers }) : route.continue();
  });
  await page.goto('/analyze');
  await visitor.button('analyze.photo').click();
  for (const [next, words] of [
    [{ ok: true, vision: 'gemini', visionRestricted: true }, 'photo.photoImportIsOffYou'],
    [{ ok: true, vision: 'something new' }, 'photo.photoImportIsUnavailableIn'],
    [null, 'photo.photoImportIsUnreachableTry'],
  ] as const) {
    await expect(visitor.shows(words)).toBeVisible();
    health = next;
    await visitor.pause(); // the button is a new one each time
    await visitor.button('common.tryAgain').click();
  }
  await expect(visitor.button('photo.choosePicture')).toBeVisible();
});

test('a picture never goes to another service than the one that was agreed to', async ({ visit }) => {
  const visitor = await openCard(visit);
  const { page } = visitor;
  await page.locator('input[type=file]').first().setInputFiles(SAMPLE);
  await expect(chosen(page)).toBeVisible();
  let sent = 0;
  await page.route(`${API_URL}/api/vision/read`, (route) => {
    sent += 1;
    return route.abort();
  });
  await page.route(`${API_URL}/api/health`, (route) =>
    route.fulfill({ json: { ok: true, vision: 'gemini' }, headers: { 'Access-Control-Allow-Origin': '*' } }),
  );
  await visitor.button('photo.readBoard').click();
  await expect(notice(page)).toHaveText(visitor.shown('photo.photoServiceChangedCheckWho'));
  await expect(visitor.shows('photo.readingOrRereadingSendsPicture')).toBeVisible();
  expect(sent).toBe(0);
});

test('a reading that takes too long is given up, and the card can be used again', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.clock.install();
  await page.goto('/analyze');
  await visitor.button('analyze.photo').click();
  await page.locator('input[type=file]').first().setInputFiles(SAMPLE);
  await page.route(`${API_URL}/api/vision/read`, () => undefined); // no answer, ever
  await visitor.button('photo.readBoard').click();
  await expect(visitor.button('photo.readingBoard')).toBeDisabled();
  await page.waitForTimeout(300); // the question whether the service is still the same comes first
  await page.clock.fastForward(66_000);
  await expect(notice(page)).toHaveText(visitor.shown('photo.itTookTooLongTry'));
  await expect(visitor.button('photo.readBoard')).toBeEnabled();
});
