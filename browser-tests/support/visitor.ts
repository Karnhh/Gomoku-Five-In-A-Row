// One person at the site: a browser window in a language, with a mouse or a finger.
import { expect, test as base } from '@playwright/test';
import type { Browser, BrowserContextOptions, Locator, Page } from '@playwright/test';
import { drawn } from './look.ts';
import { pattern, text } from './texts.ts';

/** Who the visitor is, and what they have in their hands. */
export interface VisitorOptions extends BrowserContextOptions {
  /** American English if missing */
  lang?: string;
  /** a computer's window if missing */
  size?: readonly [width: number, height: number];
  /** Taps the screen instead of clicking. */
  finger?: boolean;
  /** The test makes the page fail, so errors in the console are part of it. */
  reportsErrors?: boolean;
}

/** The board as people see it (boardGeometry.ts draws it): 15 lines, 32 apart, starting 30 from the edge. */
const LINES = 15;
const EDGE = 30;
const STEP = 32;

/** Where a point of the board is on the screen. Points count from the top left, 0 to 224. */
const pointOnScreen = (point: number, board: Locator): Promise<[number, number]> =>
  board.evaluate(
    (svg: SVGSVGElement, [x, y]) => {
      // Safari scrolls to the wrong place for an outer <svg>, so its box is asked for instead
      svg.parentElement!.scrollIntoView({ block: 'nearest' });
      const at = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()!);
      return [at.x, at.y] as [number, number];
    },
    [EDGE + STEP * (point % LINES), EDGE + STEP * Math.floor(point / LINES)],
  );

/** What a visitor sees, and what they do. */
export class Visitor {
  readonly page: Page;
  lang: string;
  readonly finger: boolean;
  /** Errors of the page, which fail the test. */
  readonly errors: string[] = [];

  constructor(page: Page, lang: string, finger: boolean, reportsErrors: boolean) {
    this.page = page;
    this.lang = lang;
    this.finger = finger;
    if (reportsErrors) return;
    const note = (message: string) => {
      // A request that failed, or was dropped because the page was left (WebKit speaks of access control
      // then), is not an error of the page: what it shows is up to the test. Nor is a size that is
      // reported one frame later because the page was still changing (ResizeObserver).
      if (!/Failed to load resource|access control checks|ResizeObserver loop/.test(message)) this.errors.push(message);
    };
    page.on('pageerror', (error) => note(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') note(message.text());
    });
  }

  /** A text of the site in the visitor's language, by its key. */
  text(key: string): string {
    return text(this.lang, key);
  }

  /** The text as the page has it, with the unseen characters that its line breaks need. */
  shown(key: string): RegExp {
    return pattern(this.text(key));
  }

  /** A button, a link or a summary by the key of its text. */
  button(key: string, within: Page | Locator = this.page): Locator {
    return within.locator('button, a.btn, summary').filter({ hasText: this.shown(key) });
  }

  /** Whatever shows exactly this text. */
  shows(key: string): Locator {
    return this.page.getByText(this.shown(key));
  }

  /** The board of a game, a room or the analysis page. */
  get board(): Locator {
    return this.page.locator('.goban');
  }

  /** The board while this visitor may place a stone. */
  get boardToPlay(): Locator {
    return this.page.locator('.goban.playable');
  }

  /** The stones that have been placed, not those that are only marked. */
  get stones(): Locator {
    return this.page.locator('.goban .stone:not(.pending, .hover-ghost)');
  }

  /** The line that says whose turn it is, or who has won. */
  get status(): Locator {
    return this.page.locator('.status');
  }

  /** The question whether the players are ready. */
  get readyPanel(): Locator {
    return this.page.locator('.ready-panel');
  }

  /** The question before a game is left. */
  get dialog(): Locator {
    return this.page.locator('.exit-dialog');
  }

  /** The big button that starts a game on this device, or creates a two-player room. */
  get startButton(): Locator {
    return this.page.locator('.setup-card .btn.big').first();
  }

  /** Start a game on this device and look at the board for a moment. */
  async startGame(): Promise<void> {
    await this.startButton.click();
    await expect(this.board).toBeVisible();
    await this.pause();
  }

  /** As long as a person needs before pressing the same spot on purpose: strayTap.ts ignores less. */
  async pause(): Promise<void> {
    // counted, like there, from the moment the screen shows what the last press did
    await drawn(this.page);
    await this.page.waitForTimeout(450);
  }

  /** Press a spot on the screen. */
  async press(x: number, y: number): Promise<void> {
    if (this.finger) await this.page.touchscreen.tap(x, y);
    else await this.page.mouse.click(x, y);
  }

  /** Press the same spot again before a slower person would have seen what the first press did. */
  async pressTwice(target: Locator): Promise<void> {
    await expect(target).toBeEnabled();
    await target.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    const box = await target.boundingBox();
    if (!box) throw new Error('nothing to press');
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    // A finger does not wait for a busy page either, so the second press does not wait for the first.
    const first = this.press(x, y);
    await this.page.waitForTimeout(140);
    await Promise.all([first, this.press(x, y)]);
  }

  /** Tap a point of any board on the page. */
  async tap(point: number, board: Locator): Promise<void> {
    await expect(board).toBeVisible();
    await this.press(...(await pointOnScreen(point, board)));
  }

  /** Tap a point once, which only marks it while "tap twice" is on. */
  async mark(point: number): Promise<void> {
    await this.tap(point, this.boardToPlay);
  }

  /** Place a stone: tap the point, and tap it again to confirm. */
  async place(point: number): Promise<void> {
    await this.mark(point);
    await this.page.waitForTimeout(100);
    await this.tap(point, this.board);
  }

  /** Choose a language in the menu, by its name in that language. */
  async chooseLanguage(name: string): Promise<void> {
    await this.page.locator('.lang-trigger').click();
    await this.page.locator('.lang-list button').filter({ hasText: name }).first().click();
  }
}

/** `visit()` opens the browser window of one more person. */
export const test = base.extend<{ visit: (options?: VisitorOptions) => Promise<Visitor> }>({
  visit: async ({ browser }, use, testInfo) => {
    const visitors: Visitor[] = [];
    await use(async (options) => {
      const visitor = await openVisitor(browser, options);
      visitors.push(visitor);
      return visitor;
    });
    // Not after a failure: the picture taken of it breaks the site's own rules about styles.
    const passed = testInfo.status === testInfo.expectedStatus;
    for (const { page, errors, lang } of visitors) {
      if (passed) expect.soft(errors, `errors on ${page.url()} (${lang})`).toEqual([]);
      await page.context().close();
    }
  },
});

/** A browser window that nobody has used before. */
async function openVisitor(browser: Browser, options: VisitorOptions = {}): Promise<Visitor> {
  const { lang = 'en-US', size = [1280, 800], finger = false, reportsErrors = false, ...rest } = options;
  const context = await browser.newContext({
    viewport: { width: size[0], height: size[1] },
    hasTouch: finger,
    reducedMotion: 'reduce',
    ...rest,
  });
  // only the first time, so that a choice made in the menu survives a reload
  await context.addInitScript((code) => {
    if (!localStorage.getItem('gomoku-handbook-lang')) localStorage.setItem('gomoku-handbook-lang', code);
  }, lang);
  return new Visitor(await context.newPage(), lang, finger, reportsErrors);
}

export { expect } from '@playwright/test';
