// Every page, running games and a room in every language on seven screens, and the colors of both themes.
import type { Page } from '@playwright/test';
import { languages } from '../client/src/i18n/languages.ts';
import { CONTRAST } from './support/contrast.ts';
import { faultsIn } from './support/inPage.ts';
import { LAYOUT } from './support/layout.ts';
import { LINES } from './support/lines.ts';
import {
  expectGoodLayout,
  expectGoodLines,
  expectReadableColors,
  expectWholeLetters,
  settled,
  unfold,
} from './support/look.ts';
import { openRoom } from './support/room.ts';
import { expect, test } from './support/visitor.ts';

const PAGES = [
  '/',
  '/play',
  '/play?online=1',
  '/play?bot=1',
  '/multi',
  '/analyze',
  '/theory',
  '/patterns',
  '/manual',
  '/references',
];
const SCREENS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'short phone', width: 375, height: 667 },
  { name: 'phone on its side', width: 667, height: 375 },
  { name: 'narrowest phone', width: 320, height: 568 },
  { name: 'folded phone on its side', width: 594, height: 368 },
  { name: 'narrow window', width: 900, height: 820 },
  { name: 'computer', width: 1280, height: 800 },
];

/** Between those, for the pages with the longest rows: the ways to play, and the tables of the theory. */
const BETWEEN = [
  { name: 'large phone', width: 412, height: 915 },
  { name: 'largest phone', width: 440, height: 956 },
  { name: 'narrow tablet', width: 720, height: 1024 },
];
/** The three tabs of the analysis have the least room there. */
const SMALLEST_ON_ITS_SIDE = [{ name: 'smallest phone on its side', width: 568, height: 320 }];
const MORE_SCREENS: Partial<Record<string, typeof SCREENS>> = {
  '/play': BETWEEN,
  '/theory': BETWEEN,
  '/analyze': SMALLEST_ON_ITS_SIDE,
};

/** Where the cards of eight players stand beside the board and are at their narrowest. */
const BESIDE_THE_BOARD = [
  { name: 'large phone on its side', width: 912, height: 356 },
  { name: 'unfolded phone', width: 951, height: 537 },
  { name: 'small laptop', width: 1024, height: 700 },
  { name: 'tablet on its side', width: 1180, height: 760 },
];

for (const { code } of languages) {
  test(`${code}: the menu fits before and after each width at which it changes`, async ({ visit }) => {
    const { page } = await visit({ lang: code });
    await page.goto('/references');
    await expect(page.locator('html')).toHaveAttribute('lang', code);
    await settled(page);
    for (const width of [280, 320, 340, 380, 480, 481, 780, 781, 900, 901, 951, 1040, 1041, 1081]) {
      await page.setViewportSize({ width, height: 600 });
      await expectGoodLayout(page, `${code}, ${width}px wide`);
    }
  });

  test(`${code}: every page fits every screen`, async ({ visit }) => {
    const { page } = await visit({ lang: code });
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      await settled(page);
      await unfold(page);
      await expectToFitEveryScreen(page, path, [...SCREENS, ...(MORE_SCREENS[path] ?? [])]);
      if (path === '/play?online=1') {
        await page.locator('.code-input').fill('K7P20');
        await expect(page.locator('.join-row .notice')).toBeVisible();
        await expectToFitEveryScreen(page, 'a wrong room code');
      }
      if (path === '/manual') {
        await page.locator('.help-search').fill(await page.locator('#online').innerText());
        await expect(page.locator('main .toc a small').first()).toBeVisible();
        await expectToFitEveryScreen(page, 'what the search found');
      }
    }
  });

  test(`${code}: games and rooms fit every screen`, async ({ visit }) => {
    const visitor = await visit({ lang: code });
    const { page } = visitor;
    for (const path of ['/play', '/multi']) {
      await page.goto(path);
      await visitor.startGame();
      await visitor.place(112);
      await page.locator('.hint-box input[type=checkbox]').first().check();
      await unfold(page);
      await expectToFitEveryScreen(page, `a game on ${path}`);
      await visitor.button('common.newGame').click();
      await expectToFitEveryScreen(page, `the question before leaving ${path}`);
    }
    await openRoom(visitor);
    await page.locator('.hint-box input[type=checkbox]').first().check(); // says that advice starts with the game
    await visitor.button('online.readyButton').click();
    await expect(visitor.readyPanel.locator('.ready-confirmation')).toBeVisible();
    await expectToFitEveryScreen(page, 'a room');
  });

  test(`${code}: the cards of eight players fit every screen`, async ({ visit }) => {
    const visitor = await visit({ lang: code });
    const { page } = visitor;
    const screens = [...SCREENS, ...BESIDE_THE_BOARD];
    const eight = page.locator('.player-count-options button').last();
    await page.goto('/multi');
    await eight.click();
    await visitor.startGame();
    await expect(page.locator('.player')).toHaveCount(8);
    await expectToFitEveryScreen(page, 'a game of eight', screens);
    await page.goto('/multi');
    await eight.click();
    await page.locator('.online-card .btn.big').click();
    await expect(page.locator('.player.empty')).toHaveCount(7);
    await expectToFitEveryScreen(page, 'a room for eight', screens);
  });
}

async function expectToFitEveryScreen(page: Page, what: string, screens = SCREENS): Promise<void> {
  for (const { name, ...size } of screens) {
    await page.setViewportSize(size);
    await expectGoodLayout(page, `${what} on a ${name}`);
  }
}

/** Where the menu, the title, the board and the buttons of the first screen are; further down, the learning
    pages only guess the height of what nobody has seen. */
const places = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('nav a, nav button, main h1, main .goban, main .btn')]
      .map((element) => ({ text: element.textContent, ...element.getBoundingClientRect().toJSON() }))
      .filter(({ top, width }) => width && top < window.innerHeight)
      .map(({ text, left, top, width }) => [text, ...[left, top, width].map(Math.round)].join(' ')),
  );

test('a page that was turned looks like one opened that way', async ({ visit }) => {
  const { page } = await visit({ lang: 'th' });
  const upright = { width: 756, height: 1026 }; // an iPad mini
  const onItsSide = { width: 1158, height: 624 };
  for (const path of PAGES) {
    const opened = new Map<object, string[]>();
    for (const size of [upright, onItsSide]) {
      await page.setViewportSize(size);
      await page.goto(path);
      await settled(page);
      opened.set(size, await places(page));
    }
    for (const size of [upright, onItsSide]) {
      await page.setViewportSize(size);
      await expect.poll(() => places(page), { message: path, timeout: 3000 }).toEqual(opened.get(size));
    }
  }
});

// the scripts that reach furthest above and below the line
for (const lang of ['th', 'fa', 'egy-Egyp', 'sux-Xsux', 'got-Runr', 'och-x-early']) {
  test(`${lang}: no letter loses its foot`, async ({ visit }) => {
    // Safari's pictures add a style, which the site's own rules (CSP) would report
    const visitor = await visit({ lang, deviceScaleFactor: 2, bypassCSP: true });
    const { page } = visitor;
    const [upright, , onItsSide] = SCREENS;
    for (const [path, ...screens] of [
      ['/multi', upright, onItsSide],
      ['/analyze', upright, onItsSide],
    ] as const) {
      await page.goto(path);
      if (path === '/analyze') await expect(page.locator('.thinking > span')).toBeVisible();
      else await visitor.startGame();
      for (const { name, ...size } of screens) {
        await page.setViewportSize(size);
        await expectWholeLetters(page, `${path} on a ${name}`);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
    }
  });
}

// These have marks that may not start a line; the other languages have commas, tested with German.
for (const lang of [
  'ja',
  'yue',
  'ko',
  'ti',
  'ne',
  'sat',
  'th',
  'egy-Egyp',
  'akk-Xsux',
  'yua-Maya',
  'got-Runr',
  'och-x-early',
  'de',
]) {
  test(`${lang}: no line starts with a comma or the like`, async ({ visit }) => {
    const { page } = await visit({ lang });
    for (const path of ['/play', '/play?bot=1', '/multi', '/manual', '/patterns', '/references']) {
      await page.goto(path);
      await settled(page);
      for (const width of [340, 402, 560, 951]) {
        await page.setViewportSize({ width, height: 700 });
        await expectGoodLines(page, `${path}, ${width}px wide`);
      }
    }
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`${theme} theme: every text can be read`, async ({ visit }) => {
    const visitor = await visit({ colorScheme: theme });
    const { page } = visitor;
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await settled(page);
      await expectReadableColors(page, path);
    }
    for (const path of ['/play', '/multi']) {
      await page.goto(path);
      await visitor.startGame();
      await visitor.place(112);
      await expectReadableColors(page, `a game on ${path}`);
    }
  });
}

// A check that finds nothing proves something only if it does find a fault when there is one.
test.describe('the checks find a planted fault', () => {
  const layout = {
    'is cut off': '.setup-card h2 { width: 40px; overflow: hidden; white-space: nowrap }',
    'leaves its box': '.btn.big { width: 60px; min-width: 0; white-space: nowrap }',
    'lies over': '.setup-card h2 { margin-bottom: -26px }',
    'too wide': '.setup-card { width: 420px }',
    covers: '.guide { margin-inline-end: -30px }',
  };
  for (const [fault, css] of Object.entries(layout)) {
    test(`text or page that ${fault}`, async ({ visit }) => {
      const { page } = await visit({ size: [375, 667], bypassCSP: true });
      await page.goto('/play');
      await settled(page);
      await page.addStyleTag({ content: css.replaceAll(/;| }/g, ' !important$&') });
      await expect.poll(() => faultsIn(page, LAYOUT)).toContainEqual(expect.stringContaining(fault));
    });
  }

  test('a heading with high marks at the edge of its section', async ({ visit }) => {
    const { page } = await visit({ lang: 'ne', bypassCSP: true });
    await page.goto('/manual');
    await settled(page);
    expect(await faultsIn(page, LAYOUT)).toEqual([]);
    await page.addStyleTag({ content: '.t-section { padding-top: 0 !important }' });
    await expect.poll(() => faultsIn(page, LAYOUT)).toContainEqual(expect.stringContaining('cut at the top'));
  });

  test('a line that ends within a Maya word', async ({ visit }) => {
    const { page } = await visit({ lang: 'yua-Maya', size: [340, 700], bypassCSP: true });
    await page.goto('/manual');
    await settled(page);
    await page.addStyleTag({ content: 'html:not(#x) main :is(p, li) { word-break: break-all !important }' });
    await expect.poll(() => faultsIn(page, LINES)).toContainEqual(expect.stringContaining('ends within'));
  });

  test('pale text', async ({ visit }) => {
    const { page } = await visit({ bypassCSP: true });
    await page.goto('/play');
    await settled(page);
    await page.addStyleTag({ content: '.muted { color: #b9b4a8 !important }' });
    await expect.poll(() => faultsIn(page, CONTRAST)).toContainEqual(expect.stringContaining('contrast'));
  });
});
