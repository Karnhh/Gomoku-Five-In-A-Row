// What a tab does when files of the site do not arrive: the network is gone, or a newer version of the
// site has replaced them while the tab was open. Each test has a host of its own.
import { Host } from './support/host.ts';
import { openRoom } from './support/room.ts';
import { expect, test as base } from './support/visitor.ts';

const test = base.extend<{ host: Host }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright reads the needed fixtures from this pattern
  host: async ({}, use) => {
    const host = await Host.start();
    await use(host);
    host.close();
  },
});

/** Long enough, in ms, for the page to find out that a language does not arrive. */
const IN_VAIN = 700;

for (const because of ['network', 'replaced'] as const) {
  for (const [path, file] of [
    ['/analyze', /Analyze/],
    ['/theory', /Theory/],
  ] as const) {
    test(`${path} says that it is missing and opens on "Try again" (${because})`, async ({ host, visit }) => {
      host.lose(file, because);
      const visitor = await visit({ reportsErrors: true });
      const { page } = visitor;
      await page.goto(`${host.url}/play`);
      await page.locator(`nav a[href="${path}"]`).click();
      await expect(visitor.shows('common.couldNotReachServerCheck')).toBeVisible();

      host.restore();
      await visitor.button('common.tryAgain').click();
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page).toHaveURL(host.url + path);
      await expect(visitor.shows('common.couldNotReachServerCheck')).toHaveCount(0);
      expect(host.opened).toBe(3); // the page had tried once by itself
    });
  }
}

test('a page that was lost on its way opens by itself once the network is back', async ({ host, visit }) => {
  host.loseUntilReload(/Analyze|Theory|\.pages-/);
  const visitor = await visit({ reportsErrors: true });
  const { page } = visitor;
  await page.goto(`${host.url}/play`);
  await page.waitForLoadState('networkidle');
  await page.locator('nav a[href="/theory"]').click();
  await expect(page.locator('main h1')).toHaveText(visitor.shown('learn.howAiChoosesMove'));
  await expect(page).toHaveURL(`${host.url}/theory`);
  expect(host.opened).toBe(2);
});

test('without a network a missing page says so and leaves the menu', async ({ host, visit }) => {
  host.lose(/Analyze/, 'network');
  const visitor = await visit({ reportsErrors: true });
  const { page } = visitor;
  await page.goto(`${host.url}/play`);
  await page.waitForLoadState('networkidle');
  host.offline = true;
  await page.locator('nav a[href="/analyze"]').click();
  await expect(visitor.shows('common.couldNotReachServerCheck')).toBeVisible();
  await page.locator('nav a[href="/play"]').click();
  await expect(visitor.startButton).toBeVisible();
  expect(host.opened).toBe(1);
});

test('the first page keeps the language of the visitor when its texts are lost once', async ({ host, visit }) => {
  const visitor = await visit({ lang: 'th', reportsErrors: true });
  const { page } = visitor;
  let isFirst = true;
  await page.route(/locale-th-/, (route) => {
    const isLost = isFirst;
    isFirst = false;
    return isLost ? route.abort() : route.continue();
  });
  await page.goto(`${host.url}/play`);
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'th');
});

for (const [file, because] of [
  [/index-.*\.js/, 'network'], // the script itself, without which nothing else can help
  [/index-.*\.js/, 'silence'],
  [/locale-/, 'silence'],
] as const) {
  test(`a page that does not start says so and starts when it is loaded again (${file}, ${because})`, async ({
    host,
    visit,
  }) => {
    host.lose(file, because);
    const visitor = await visit({ reportsErrors: true });
    const { page } = visitor;
    await page.goto(`${host.url}/play`, { waitUntil: 'commit' });
    const word = page.locator('.not-started');
    await page.waitForTimeout(3000);
    await expect(word).toBeHidden(); // a slow network is not a broken one yet
    await expect(word).toBeVisible({ timeout: 12_000 });

    host.restore();
    await word.locator('a').last().click();
    await expect(page.locator('main h1')).toBeVisible();
    await expect(word).toHaveCount(0);
  });
}

test('a language chosen without a network can be chosen again later', async ({ host, visit }) => {
  const visitor = await visit();
  const language = visitor.page.locator('html');
  await visitor.page.goto(`${host.url}/play`);
  await visitor.page.waitForLoadState('networkidle');
  host.offline = true;
  await visitor.chooseLanguage('Deutsch');
  await visitor.page.waitForTimeout(IN_VAIN);
  await expect(language).toHaveAttribute('lang', 'en-US');

  host.offline = false;
  await visitor.chooseLanguage('Deutsch');
  await expect(language).toHaveAttribute('lang', 'de');
});

test('the last language chosen wins over one that did not arrive', async ({ host, visit }) => {
  host.lose(/locale-de/, 'replaced');
  const visitor = await visit({ reportsErrors: true });
  await visitor.page.goto(`${host.url}/play`);
  await visitor.page.waitForLoadState('networkidle');
  // the page is still finding out why German is missing when Polish is chosen: that takes two answers
  host.delay = 1500;
  await visitor.chooseLanguage('Deutsch');
  await visitor.page.waitForTimeout(host.delay + 100);
  await visitor.chooseLanguage('Polski');
  await expect(visitor.page.locator('html')).toHaveAttribute('lang', 'pl');
  await visitor.page.waitForTimeout(1500);
  await expect(visitor.page.locator('html')).toHaveAttribute('lang', 'pl');
  expect(host.opened).toBe(1);
});

test('a language that does not arrive never costs a game', async ({ host, visit }) => {
  host.lose(/locale-de/, 'network');
  const visitor = await visit();
  await visitor.page.goto(`${host.url}/play`);
  await visitor.startGame();
  await visitor.place(112);
  await visitor.chooseLanguage('Deutsch');
  await visitor.page.waitForTimeout(IN_VAIN);
  await expect(visitor.stones).toHaveCount(1);
  expect(host.opened).toBe(1);

  // nor one that has ended, whose board and replay are still there to look at
  for (const [i, point] of [127, 113, 128, 114, 129, 115, 130, 116].entries()) {
    await visitor.place(point);
    await expect(visitor.stones).toHaveCount(i + 2);
  }
  await expect(visitor.status).toHaveClass(/over/);
  await visitor.chooseLanguage('Deutsch');
  await visitor.page.waitForTimeout(IN_VAIN);
  await expect(visitor.stones).toHaveCount(9);
  expect(host.opened).toBe(1);
});

test('a game changes its language although the texts of the manual do not arrive', async ({ host, visit }) => {
  host.lose(/locale-de\.pages/, 'network');
  const visitor = await visit({ reportsErrors: true });
  const { page } = visitor;
  await page.goto(`${host.url}/play`);
  await visitor.startGame();
  await visitor.place(112);
  await visitor.chooseLanguage('Deutsch');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(visitor.stones).toHaveCount(1);
  visitor.lang = 'de';
  await visitor.place(113);
  await expect(visitor.stones).toHaveCount(2);
  expect(host.opened).toBe(1);

  // none of the other pages needs them, and the manual says that they are missing
  for (const path of ['/', '/multi', '/analyze']) {
    await page.goto(host.url + path);
    await expect(page.locator('main h1')).toBeVisible();
  }
  await page.locator('nav a[href="/manual"], a[href="/manual"]').first().click();
  await expect(visitor.shows('common.couldNotReachServerCheck')).toBeVisible();
  host.restore();
  await visitor.button('common.tryAgain').click();
  await expect(page.locator('#play h2')).toBeVisible();
});

test('nor a position set up to be analyzed', async ({ host, visit }) => {
  host.lose(/locale-de/, 'network');
  const visitor = await visit();
  const { page } = visitor;
  await page.goto(`${host.url}/analyze`);
  await visitor.mark(112);
  await expect(visitor.stones).toHaveCount(1);
  await visitor.chooseLanguage('Deutsch');
  await page.waitForTimeout(IN_VAIN);
  await expect(visitor.stones).toHaveCount(1);
  expect(host.opened).toBe(1);
});

test('nor a picture of a board', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  // on the site for all tests: the API answers no other
  await page.route(/locale-de/, (route) => route.abort());
  await page.goto('/analyze');
  await visitor.button('analyze.photo').click();
  await page.locator('input[type=file]').first().setInputFiles('../experiments/vision/sample-mock.png');
  await expect(visitor.button('photo.readBoard')).toBeVisible();
  await visitor.chooseLanguage('Deutsch');
  await page.waitForTimeout(IN_VAIN);
  await expect(visitor.button('photo.readBoard')).toBeVisible();
});

test('nor the seat in a room when the browser keeps nothing', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.addInitScript(() => {
    for (const storage of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, storage, {
        get() {
          throw new DOMException('The operation is insecure.', 'SecurityError');
        },
      });
    }
  });
  await page.route(/locale-de/, (route) => route.abort());
  await openRoom(visitor);
  await expect(visitor.button('online.readyButton')).toBeVisible();
  await visitor.chooseLanguage('Deutsch');
  await page.waitForTimeout(IN_VAIN);
  await expect(visitor.button('online.readyButton')).toBeVisible();
});

test('a tab of an older version reloads itself to open a page', async ({ host, visit }) => {
  host.lose(/Analyze/, 'network'); // not fetched ahead
  const visitor = await visit({ reportsErrors: true });
  await visitor.page.goto(`${host.url}/play`);
  await visitor.page.waitForLoadState('networkidle');
  host.deploy();
  await visitor.page.locator('nav a[href="/analyze"]').click();
  await expect(visitor.page.locator('main h1')).toHaveText(visitor.shown('analyze.analyzeBoard'));
  expect(host.opened).toBe(2);
});

test('a tab of an older version reloads itself to change the language', async ({ host, visit }) => {
  const visitor = await visit({ reportsErrors: true });
  await visitor.page.goto(`${host.url}/play`);
  await visitor.page.waitForLoadState('networkidle');
  host.deploy();
  await visitor.chooseLanguage('Deutsch');
  await expect(visitor.page.locator('html')).toHaveAttribute('lang', 'de');
  expect(host.opened).toBe(2);
});

test('lines with chosen breaks fit when their fonts come late', async ({ host, visit }) => {
  // the width of the widest line of each text, as the page has measured it
  const measured = async () => {
    const { page } = await visit({ lang: 'de', size: [390, 844] });
    const fonts = page.waitForEvent('requestfinished', (request) => /latin-400.*\.woff2/.test(request.url()));
    await page.goto(host.url);
    await fonts;
    await page.waitForTimeout(500);
    return page
      .locator('.lines')
      .evaluateAll((all) => all.map((element) => Number((element as HTMLElement).style.getPropertyValue('--lines-k'))));
  };
  const atOnce = await measured();
  expect(atOnce.length).toBeGreaterThan(0);

  host.delay = 1500; // the page does not wait that long and starts with a spare font
  host.delayed = /\.woff2$/;
  const late = await measured();
  late.forEach((width, i) => expect(width).toBeCloseTo(atOnce[i], 1));
});

test('a tab does not reload again and again when that does not help', async ({ host, visit }) => {
  host.deploy(/Analyze/);
  const visitor = await visit({ reportsErrors: true });
  await visitor.page.goto(`${host.url}/analyze`);
  await expect(visitor.shows('common.couldNotReachServerCheck')).toBeVisible();
  await visitor.page.waitForTimeout(2000);
  expect(host.opened).toBe(2);
});

test('the bot plays on when a newer version comes out during a game', async ({ host, visit }) => {
  const visitor = await visit();
  const engine = visitor.page.waitForResponse(/\/assets\/worker-/);
  await visitor.page.goto(`${host.url}/play?bot=1`);
  await (await engine).finished(); // the page keeps a copy of it
  await visitor.page.waitForTimeout(200);
  host.deploy();

  await visitor.startGame();
  await expect(visitor.boardToPlay).toBeVisible(); // after the bot's move, if it goes first
  const before = await visitor.stones.count();
  await visitor.place(before ? 98 : 112);
  await expect(visitor.stones).toHaveCount(before + 2);
  expect(host.opened).toBe(1);
});
